import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoomRole, RoomStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LivekitService } from '../livekit/livekit.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { RoomsGateway } from './rooms.gateway';

@Injectable()
export class RoomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly livekit: LivekitService,
    private readonly gateway: RoomsGateway
  ) {}

  async listRooms(category?: string) {
    const rooms = await this.prisma.room.findMany({
      where: {
        status: { in: [RoomStatus.LIVE, RoomStatus.SCHEDULED] },
        ...(category && category !== 'All' ? { category } : {}),
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        host: {
          select: {
            id: true,
            profile: { select: { displayName: true, username: true } },
          },
        },
        _count: {
          select: { members: { where: { leftAt: null } } },
        },
      },
    });

    return {
      items: rooms.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        language: r.language,
        status: r.status,
        scheduledFor: r.scheduledFor,
        hostName: r.host.profile?.displayName ?? 'Host',
        participantCount: r._count.members,
      })),
    };
  }

  async createRoom(hostId: string, dto: CreateRoomDto) {
    const livekitRoomName = `ishqya-room-${randomUUID()}`;
    const status = dto.scheduledFor ? RoomStatus.SCHEDULED : RoomStatus.LIVE;

    const room = await this.prisma.room.create({
      data: {
        hostId,
        title: dto.title.trim(),
        category: dto.category.trim(),
        language: dto.language?.trim() || 'English',
        livekitRoomName,
        status,
        scheduledFor: dto.scheduledFor ? new Date(dto.scheduledFor) : null,
        members: {
          create: {
            userId: hostId,
            role: RoomRole.HOST,
          },
        },
      },
    });

    const token = await this.livekit.createRoomToken(
      livekitRoomName,
      hostId,
      'Host',
      { canPublish: true, canSubscribe: true, canPublishData: true }
    );

    return {
      room,
      livekitUrl: this.livekit.getServerUrl(),
      token,
    };
  }

  async getRoomDetails(roomId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        members: {
          where: { leftAt: null },
          include: {
            user: {
              select: {
                id: true,
                profile: { select: { displayName: true, username: true } },
              },
            },
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException('Room not found.');
    }

    return {
      id: room.id,
      hostId: room.hostId,
      title: room.title,
      category: room.category,
      language: room.language,
      status: room.status,
      livekitRoomName: room.livekitRoomName,
      members: room.members.map((m) => ({
        id: m.id,
        userId: m.userId,
        displayName: m.user.profile?.displayName ?? 'Member',
        role: m.role,
        handRaised: m.handRaised,
        isMuted: m.isMuted,
      })),
    };
  }

  async joinRoom(roomId: string, userId: string) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room || room.status === RoomStatus.ENDED) {
      throw new NotFoundException('Room is not active.');
    }

    const member = await this.prisma.roomMember.upsert({
      where: { roomId_userId: { roomId, userId } },
      create: {
        roomId,
        userId,
        role: room.hostId === userId ? RoomRole.HOST : RoomRole.LISTENER,
      },
      update: { leftAt: null },
    });

    const canSpeak =
      member.role === RoomRole.HOST ||
      member.role === RoomRole.MODERATOR ||
      member.role === RoomRole.SPEAKER;

    const token = await this.livekit.createRoomToken(
      room.livekitRoomName,
      userId,
      'Member',
      { canPublish: canSpeak, canSubscribe: true, canPublishData: true }
    );

    this.gateway.emitRoomUpdated(roomId, 'room:updated');

    return {
      member,
      livekitUrl: this.livekit.getServerUrl(),
      token,
    };
  }

  async leaveRoom(roomId: string, userId: string) {
    await this.prisma.roomMember.updateMany({
      where: { roomId, userId, leftAt: null },
      data: { leftAt: new Date(), handRaised: false },
    });
    this.gateway.emitRoomUpdated(roomId, 'room:updated');
    return { left: true };
  }

  async toggleRaiseHand(roomId: string, userId: string, raised: boolean) {
    await this.prisma.roomMember.update({
      where: { roomId_userId: { roomId, userId } },
      data: { handRaised: raised },
    });
    this.gateway.emitRoomUpdated(roomId, 'room:updated');
    return { handRaised: raised };
  }

  private async assertModeratorOrHost(roomId: string, actorUserId: string) {
    const actor = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId: actorUserId } },
    });
    if (
      !actor ||
      actor.leftAt !== null ||
      (actor.role !== RoomRole.HOST && actor.role !== RoomRole.MODERATOR)
    ) {
      throw new ForbiddenException(
        'Only Host or Moderator can manage room participants.'
      );
    }
    return actor;
  }

  async setMemberRole(
    roomId: string,
    actorUserId: string,
    targetUserId: string,
    role: RoomRole
  ) {
    await this.assertModeratorOrHost(roomId, actorUserId);

    const updated = await this.prisma.roomMember.update({
      where: { roomId_userId: { roomId, userId: targetUserId } },
      data: { role, handRaised: false },
    });
    this.gateway.emitRoomUpdated(roomId, 'room:updated');
    return updated;
  }

  async muteMember(
    roomId: string,
    actorUserId: string,
    targetUserId: string,
    isMuted: boolean
  ) {
    await this.assertModeratorOrHost(roomId, actorUserId);
    const updated = await this.prisma.roomMember.update({
      where: { roomId_userId: { roomId, userId: targetUserId } },
      data: { isMuted },
    });
    this.gateway.emitRoomUpdated(roomId, 'room:updated');
    return updated;
  }

  async removeMember(
    roomId: string,
    actorUserId: string,
    targetUserId: string
  ) {
    await this.assertModeratorOrHost(roomId, actorUserId);
    await this.prisma.roomMember.updateMany({
      where: { roomId, userId: targetUserId },
      data: { leftAt: new Date() },
    });
    this.gateway.emitRoomUpdated(roomId, 'room:updated', {
      removedUserId: targetUserId,
    });
    return { removed: true };
  }

  async endRoom(roomId: string, actorUserId: string) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found.');
    if (room.hostId !== actorUserId) {
      throw new ForbiddenException('Only the room Host can end the room.');
    }

    await this.prisma.room.update({
      where: { id: roomId },
      data: { status: RoomStatus.ENDED, endedAt: new Date() },
    });
    this.gateway.emitRoomUpdated(roomId, 'room:ended');
    return { ended: true };
  }
}

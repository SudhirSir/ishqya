import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CallStatus, RoomStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminOperationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Privacy-strict Video Call metadata view:
   * Never returns LiveKit tokens, stream URLs, or recordings.
   */
  async listCalls(status?: CallStatus) {
    const items = await this.prisma.call.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        mode: true,
        language: true,
        status: true,
        startedAt: true,
        endedAt: true,
        createdAt: true,
        participants: {
          select: { userId: true, accepted: true, joinedAt: true, leftAt: true },
        },
      },
    });
    return { items };
  }

  async endCall(callId: string, adminId: string, reason: string) {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('A safety or operational reason is required.');
    }
    const call = await this.prisma.call.findUnique({ where: { id: callId } });
    if (!call) throw new NotFoundException('Call session not found.');

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.call.update({
        where: { id: callId },
        data: { status: CallStatus.ENDED, endedAt: now },
      }),
      this.prisma.adminActivity.create({
        data: {
          adminId,
          action: 'CALL_TERMINATED',
          targetEntity: 'calls',
          targetId: callId,
          reason: reason.trim(),
        },
      }),
    ]);
    return { ended: true, callId };
  }

  async listRooms(status?: RoomStatus) {
    const items = await this.prisma.room.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        title: true,
        category: true,
        language: true,
        status: true,
        createdAt: true,
        host: {
          select: { id: true, profile: { select: { displayName: true, username: true } } },
        },
        _count: { select: { members: { where: { leftAt: null } } } },
      },
    });
    return { items };
  }

  async closeRoom(roomId: string, adminId: string, reason: string) {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('Reason required to close a room.');
    }
    await this.prisma.$transaction([
      this.prisma.room.update({
        where: { id: roomId },
        data: { status: RoomStatus.ENDED, endedAt: new Date() },
      }),
      this.prisma.adminActivity.create({
        data: {
          adminId,
          action: 'ROOM_CLOSED',
          targetEntity: 'rooms',
          targetId: roomId,
          reason: reason.trim(),
        },
      }),
    ]);
    return { closed: true, roomId };
  }

  async listMatches() {
    const items = await this.prisma.match.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        userAId: true,
        userBId: true,
        isActive: true,
        createdAt: true,
        _count: { select: { messages: true } },
      },
    });
    return { items };
  }

  async getMessageSafetyMetadata() {
    const [totalMessages, pendingRequests] = await Promise.all([
      this.prisma.message.count(),
      this.prisma.messageRequest.count({ where: { status: 'PENDING' } }),
    ]);
    return {
      totalMessages,
      pendingRequests,
      privacyNote: 'Private message contents are not exposed to administrators.',
    };
  }
}

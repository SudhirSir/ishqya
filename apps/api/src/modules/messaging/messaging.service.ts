import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MessageType, RequestStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { SendMessageDto } from './dto/send-message.dto';
import { MessagingGateway } from './messaging.gateway';

@Injectable()
export class MessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly matchingService: MatchingService,
    private readonly gateway: MessagingGateway
  ) {}

  private async assertActiveMatchMember(matchId: string, userId: string) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match || !match.isActive) {
      throw new NotFoundException('Active match not found.');
    }

    if (match.userAId !== userId && match.userBId !== userId) {
      throw new ForbiddenException('You are not a participant in this chat.');
    }

    const partnerId = match.userAId === userId ? match.userBId : match.userAId;
    const blocked = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: partnerId },
          { blockerId: partnerId, blockedId: userId },
        ],
      },
    });
    if (blocked) {
      throw new ForbiddenException('Conversation is blocked.');
    }

    return { match, partnerId };
  }

  async getMessages(matchId: string, userId: string, limit = 50) {
    await this.assertActiveMatchMember(matchId, userId);

    const messages = await this.prisma.message.findMany({
      where: { matchId },
      orderBy: { createdAt: 'asc' },
      take: Math.min(Math.max(limit, 1), 100),
    });

    return { items: messages };
  }

  async sendMessage(matchId: string, userId: string, dto: SendMessageDto) {
    const { partnerId } = await this.assertActiveMatchMember(matchId, userId);

    const message = await this.prisma.message.create({
      data: {
        matchId,
        senderId: userId,
        type: dto.type ?? MessageType.TEXT,
        content: dto.content.trim(),
        mediaUrl: dto.mediaUrl,
      },
    });

    this.gateway.emitNewMessage(matchId, partnerId, message);
    return message;
  }

  async markAsRead(matchId: string, userId: string) {
    await this.assertActiveMatchMember(matchId, userId);

    const prefs = await this.prisma.userPreference.findUnique({
      where: { userId },
      select: { readReceipts: true },
    });

    const readAt = new Date();
    await this.prisma.message.updateMany({
      where: {
        matchId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt },
    });

    if (prefs?.readReceipts ?? true) {
      this.gateway.emitMessagesRead(matchId, userId, readAt);
    }

    return { success: true, readAt: readAt.toISOString() };
  }

  async getIncomingRequests(userId: string) {
    const requests = await this.prisma.messageRequest.findMany({
      where: {
        toUserId: userId,
        status: RequestStatus.PENDING,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        fromUser: {
          select: {
            id: true,
            profile: {
              select: {
                displayName: true,
                username: true,
                verificationStatus: true,
              },
            },
          },
        },
      },
    });

    return {
      items: requests.map((r) => ({
        id: r.id,
        introText: r.introText,
        createdAt: r.createdAt,
        fromUser: {
          userId: r.fromUser.id,
          displayName: r.fromUser.profile?.displayName ?? 'ISHQYA Member',
          username: r.fromUser.profile?.username ?? '',
          isVerified: r.fromUser.profile?.verificationStatus === 'VERIFIED',
        },
      })),
    };
  }

  async sendMessageRequest(
    fromUserId: string,
    toUserId: string,
    introText: string
  ) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('Cannot send a message request to yourself.');
    }

    const [prefs, blocked] = await Promise.all([
      this.prisma.userPreference.findUnique({
        where: { userId: toUserId },
        select: { allowMessageRequests: true },
      }),
      this.prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: fromUserId, blockedId: toUserId },
            { blockerId: toUserId, blockedId: fromUserId },
          ],
        },
      }),
    ]);

    if (blocked) {
      throw new ForbiddenException('Interaction is not permitted.');
    }
    if (prefs && !prefs.allowMessageRequests) {
      throw new ForbiddenException(
        'This user does not accept message requests.'
      );
    }

    return this.prisma.messageRequest.upsert({
      where: { fromUserId_toUserId: { fromUserId, toUserId } },
      create: {
        fromUserId,
        toUserId,
        introText: introText.trim(),
        status: RequestStatus.PENDING,
      },
      update: {
        introText: introText.trim(),
        status: RequestStatus.PENDING,
      },
    });
  }

  async respondToRequest(
    requestId: string,
    userId: string,
    action: 'accept' | 'decline'
  ) {
    const req = await this.prisma.messageRequest.findUnique({
      where: { id: requestId },
    });

    if (!req || req.toUserId !== userId) {
      throw new NotFoundException('Message request not found.');
    }

    if (action === 'decline') {
      return this.prisma.messageRequest.update({
        where: { id: requestId },
        data: { status: RequestStatus.DECLINED },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.messageRequest.update({
        where: { id: requestId },
        data: { status: RequestStatus.ACCEPTED },
      });

      const match = await this.matchingService.createMutualMatch(
        tx,
        req.fromUserId,
        req.toUserId,
        'match'
      );

      await tx.message.create({
        data: {
          matchId: match.id,
          senderId: req.fromUserId,
          type: MessageType.TEXT,
          content: req.introText,
        },
      });

      return { status: RequestStatus.ACCEPTED, matchId: match.id };
    });
  }
}

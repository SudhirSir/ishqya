import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountStatus, CallStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { LivekitService } from '../livekit/livekit.service';
import { MatchingService } from '../matching/matching.service';
import { CallsGateway } from './calls.gateway';
import { JoinQueueDto } from './dto/join-queue.dto';

interface QueueEntry {
  userId: string;
  joinedAt: number;
}

@Injectable()
export class CallsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly livekit: LivekitService,
    private readonly matchingService: MatchingService,
    private readonly gateway: CallsGateway
  ) {}

  private queueKey(language: string): string {
    return `video_queue:${language.trim().toLowerCase()}`;
  }

  private async readQueue(language: string): Promise<QueueEntry[]> {
    const raw = await this.redis.get(this.queueKey(language));
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as QueueEntry[];
      const cutoff = Date.now() - 120_000;
      return parsed.filter((e) => e.joinedAt > cutoff);
    } catch {
      return [];
    }
  }

  private async writeQueue(language: string, entries: QueueEntry[]) {
    await this.redis.set(
      this.queueKey(language),
      JSON.stringify(entries),
      120
    );
  }

  private normalizeLanguages(language?: string, languages?: string[]): string[] {
    const raw = languages?.length ? languages : language ? [language] : ['English'];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of raw) {
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(trimmed);
      }
    }
    return result.length > 0 ? result : ['English'];
  }

  async joinQueue(userId: string, dto: JoinQueueDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: { select: { displayName: true, username: true } },
        blocksInitiated: { select: { blockedId: true } },
        blocksReceived: { select: { blockerId: true } },
      },
    });

    if (!user || user.status !== AccountStatus.ACTIVE || !user.isAgeConfirmed) {
      throw new ForbiddenException(
        'Verified 18+ active account required for Random Video Chat.'
      );
    }

    const blockedSet = new Set<string>([
      ...user.blocksInitiated.map((b) => b.blockedId),
      ...user.blocksReceived.map((b) => b.blockerId),
    ]);

    const requestedLanguages = this.normalizeLanguages(dto.language, dto.languages);
    let matchedLanguage: string | null = null;
    let partnerEntry: QueueEntry | null = null;

    for (const lang of requestedLanguages) {
      const queue = await this.readQueue(lang);
      const partnerIndex = queue.findIndex(
        (entry) => entry.userId !== userId && !blockedSet.has(entry.userId)
      );
      if (partnerIndex !== -1) {
        [partnerEntry] = queue.splice(partnerIndex, 1);
        await this.writeQueue(lang, queue);
        matchedLanguage = lang;
        break;
      }
    }

    if (!partnerEntry || !matchedLanguage) {
      await Promise.all(
        requestedLanguages.map(async (lang) => {
          const queue = await this.readQueue(lang);
          const filtered = queue.filter((e) => e.userId !== userId);
          filtered.push({ userId, joinedAt: Date.now() });
          await this.writeQueue(lang, filtered);
        })
      );
      return { status: CallStatus.SEARCHING };
    }

    const partnerUser = await this.prisma.user.findUnique({
      where: { id: partnerEntry.userId },
      include: {
        profile: { select: { displayName: true, username: true } },
      },
    });

    const roomName = `ishqya-vc-${randomUUID()}`;
    const call = await this.prisma.call.create({
      data: {
        livekitRoomName: roomName,
        mode: 'video',
        language: matchedLanguage,
        status: CallStatus.INVITED,
        participants: {
          create: [{ userId }, { userId: partnerEntry.userId }],
        },
      },
    });

    this.gateway.emitToUser(userId, 'video:match-found', {
      callId: call.id,
      language: dto.language,
      partner: {
        userId: partnerEntry.userId,
        displayName: partnerUser?.profile?.displayName ?? 'ISHQYA Member',
      },
    });

    this.gateway.emitToUser(partnerEntry.userId, 'video:match-found', {
      callId: call.id,
      language: dto.language,
      partner: {
        userId,
        displayName: user.profile?.displayName ?? 'ISHQYA Member',
      },
    });

    return {
      status: CallStatus.INVITED,
      callId: call.id,
      partner: {
        userId: partnerEntry.userId,
        displayName: partnerUser?.profile?.displayName ?? 'ISHQYA Member',
      },
    };
  }

  async leaveQueue(userId: string, languageOrLanguages: string | string[]) {
    const langs = Array.isArray(languageOrLanguages)
      ? this.normalizeLanguages(undefined, languageOrLanguages)
      : this.normalizeLanguages(languageOrLanguages);
    await Promise.all(
      langs.map(async (lang) => {
        const queue = await this.readQueue(lang);
        await this.writeQueue(
          lang,
          queue.filter((e) => e.userId !== userId)
        );
      })
    );
    return { left: true };
  }

  async respondInvite(
    callId: string,
    userId: string,
    action: 'accept' | 'decline'
  ) {
    const call = await this.prisma.call.findUnique({
      where: { id: callId },
      include: {
        participants: {
          include: {
            user: {
              include: {
                profile: { select: { displayName: true } },
              },
            },
          },
        },
      },
    });

    if (!call) {
      throw new NotFoundException('Video chat session not found.');
    }

    const me = call.participants.find((p) => p.userId === userId);
    const partner = call.participants.find((p) => p.userId !== userId);
    if (!me || !partner) {
      throw new ForbiddenException('You are not part of this session.');
    }

    if (action === 'decline') {
      await this.prisma.call.update({
        where: { id: callId },
        data: { status: CallStatus.CANCELLED, endedAt: new Date() },
      });
      this.gateway.emitToUser(partner.userId, 'video:cancelled', { callId });
      return { status: CallStatus.CANCELLED };
    }

    await this.prisma.callParticipant.update({
      where: { id: me.id },
      data: { accepted: true },
    });

    if (!partner.accepted) {
      return { status: CallStatus.INVITED, waitingForPartner: true };
    }

    await this.prisma.call.update({
      where: { id: callId },
      data: { status: CallStatus.ACTIVE, startedAt: new Date() },
    });

    const livekitUrl = this.livekit.getServerUrl();
    const [myToken, partnerToken] = await Promise.all([
      this.livekit.createRoomToken(
        call.livekitRoomName,
        me.userId,
        me.user.profile?.displayName ?? 'Member'
      ),
      this.livekit.createRoomToken(
        call.livekitRoomName,
        partner.userId,
        partner.user.profile?.displayName ?? 'Member'
      ),
    ]);

    this.gateway.emitToUser(partner.userId, 'video:session-ready', {
      callId,
      roomName: call.livekitRoomName,
      livekitUrl,
      token: partnerToken,
    });

    this.gateway.emitToUser(me.userId, 'video:session-ready', {
      callId,
      roomName: call.livekitRoomName,
      livekitUrl,
      token: myToken,
    });

    return {
      status: CallStatus.ACTIVE,
      roomName: call.livekitRoomName,
      livekitUrl,
      token: myToken,
    };
  }

  async endCall(callId: string, userId: string) {
    const call = await this.prisma.call.findUnique({
      where: { id: callId },
      include: { participants: true },
    });

    if (!call) {
      throw new NotFoundException('Video chat session not found.');
    }

    const me = call.participants.find((p) => p.userId === userId);
    const partner = call.participants.find((p) => p.userId !== userId);
    if (!me) {
      throw new ForbiddenException('You are not part of this session.');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.call.update({
        where: { id: callId },
        data: { status: CallStatus.ENDED, endedAt: now },
      }),
      this.prisma.callParticipant.update({
        where: { id: me.id },
        data: { leftAt: now },
      }),
    ]);

    if (partner) {
      this.gateway.emitToUser(partner.userId, 'video:ended', { callId });
    }

    return { status: CallStatus.ENDED, callId };
  }

  async connectAfterCall(
    callId: string,
    userId: string,
    wantsMatch: boolean
  ) {
    const call = await this.prisma.call.findUnique({
      where: { id: callId },
      include: { participants: true },
    });

    if (!call) {
      throw new NotFoundException('Video chat session not found.');
    }

    const me = call.participants.find((p) => p.userId === userId);
    const partner = call.participants.find((p) => p.userId !== userId);
    if (!me || !partner) {
      throw new ForbiddenException('You are not part of this session.');
    }

    await this.prisma.callParticipant.update({
      where: { id: me.id },
      data: { wantsMatch },
    });

    if (!wantsMatch || !partner.wantsMatch) {
      return { matched: false, match: null };
    }

    const match = await this.prisma.$transaction((tx) =>
      this.matchingService.createMutualMatch(
        tx,
        me.userId,
        partner.userId,
        'video_chat'
      )
    );

    return { matched: true, match };
  }
}

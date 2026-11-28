import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  canonicalPair(userOneId: string, userTwoId: string): [string, string] {
    return userOneId < userTwoId
      ? [userOneId, userTwoId]
      : [userTwoId, userOneId];
  }

  async createMutualMatch(
    tx: Prisma.TransactionClient,
    userOneId: string,
    userTwoId: string,
    source: 'match' | 'video_chat' = 'match'
  ) {
    const [userAId, userBId] = this.canonicalPair(userOneId, userTwoId);

    const match = await tx.match.upsert({
      where: { userAId_userBId: { userAId, userBId } },
      create: { userAId, userBId, isActive: true },
      update: { isActive: true, unmatchedAt: null },
    });

    await tx.connection.upsert({
      where: { userAId_userBId: { userAId, userBId } },
      create: { userAId, userBId, source },
      update: { source },
    });

    await tx.notification.createMany({
      data: [
        {
          userId: userOneId,
          type: 'NEW_MATCH',
          title: "It's a Match!",
          body: 'You have a new mutual connection on ISHQYA.',
          data: { matchId: match.id, partnerUserId: userTwoId },
        },
        {
          userId: userTwoId,
          type: 'NEW_MATCH',
          title: "It's a Match!",
          body: 'You have a new mutual connection on ISHQYA.',
          data: { matchId: match.id, partnerUserId: userOneId },
        },
      ],
    });

    return match;
  }

  async getMyMatches(userId: string) {
    const matches = await this.prisma.match.findMany({
      where: {
        isActive: true,
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        userA: {
          select: {
            id: true,
            profile: {
              select: {
                displayName: true,
                username: true,
                verificationStatus: true,
                photos: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
        userB: {
          select: {
            id: true,
            profile: {
              select: {
                displayName: true,
                username: true,
                verificationStatus: true,
                photos: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
      },
    });

    return {
      items: matches.map((m) => {
        const partner = m.userAId === userId ? m.userB : m.userA;
        return {
          matchId: m.id,
          createdAt: m.createdAt,
          partner: {
            userId: partner.id,
            displayName: partner.profile?.displayName ?? 'ISHQYA Member',
            username: partner.profile?.username ?? '',
            isVerified: partner.profile?.verificationStatus === 'VERIFIED',
            photoUrl: partner.profile?.photos[0]?.url ?? null,
          },
        };
      }),
    };
  }
}

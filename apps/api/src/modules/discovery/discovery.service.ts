import { Injectable } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export type DiscoveryFilter =
  | 'all'
  | 'shared_interests'
  | 'languages'
  | 'available_now';

export interface DiscoveryCardDto {
  id: string;
  displayName: string;
  username: string;
  age?: number;
  showAge: boolean;
  bio: string;
  photos: string[];
  interests: string[];
  commonInterests: string[];
  languages: string[];
  city?: string;
  isVerified: boolean;
  isAvailableNow: boolean;
}

@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async getFeed(
    userId: string,
    filter: DiscoveryFilter = 'all',
    limit = 20
  ): Promise<{ items: DiscoveryCardDto[] }> {
    const me = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: {
          include: { interests: { include: { interest: true } } },
        },
        preferences: true,
        sentLikes: { select: { toUserId: true } },
        sentPasses: { select: { toUserId: true } },
        blocksInitiated: { select: { blockedId: true } },
        blocksReceived: { select: { blockerId: true } },
        matchesAsA: { where: { isActive: true }, select: { userBId: true } },
        matchesAsB: { where: { isActive: true }, select: { userAId: true } },
      },
    });

    if (!me) {
      return { items: [] };
    }

    const excludedIds = new Set<string>([
      userId,
      ...me.sentLikes.map((l) => l.toUserId),
      ...me.sentPasses.map((p) => p.toUserId),
      ...me.blocksInitiated.map((b) => b.blockedId),
      ...me.blocksReceived.map((b) => b.blockerId),
      ...me.matchesAsA.map((m) => m.userBId),
      ...me.matchesAsB.map((m) => m.userAId),
    ]);

    const myInterests = new Set(
      (me.profile?.interests ?? []).map((ui) => ui.interest.name)
    );
    const myLanguages = new Set(me.profile?.languages ?? []);
    const preferredGenders = me.preferences?.datingPreferences ?? [];
    const currentYear = new Date().getFullYear();

    const candidates = await this.prisma.user.findMany({
      where: {
        id: { notIn: Array.from(excludedIds) },
        status: AccountStatus.ACTIVE,
        isAgeConfirmed: true,
        profile: {
          is: {
            onboardingComplete: true,
            ...(preferredGenders.length > 0
              ? { genderIdentity: { in: preferredGenders } }
              : {}),
          },
        },
      },
      take: Math.min(limit * 3, 60),
      include: {
        preferences: true,
        profile: {
          include: {
            photos: { orderBy: { position: 'asc' } },
            interests: { include: { interest: true } },
          },
        },
      },
    });

    const scored = candidates
      .filter((c) => {
        if (!c.profile) return false;
        const age = c.birthYear ? currentYear - c.birthYear : null;
        if (age !== null && age < 18) return false;
        if (me.preferences && age !== null) {
          if (age < me.preferences.minAge || age > me.preferences.maxAge) {
            return false;
          }
        }
        return true;
      })
      .map((c) => {
        const profile = c.profile!;
        const candidateInterests = profile.interests.map((ui) => ui.interest.name);
        const commonInterests = candidateInterests.filter((name) =>
          myInterests.has(name)
        );
        const sharedLanguages = profile.languages.filter((l) =>
          myLanguages.has(l)
        );

        const isAvailableNow =
          Boolean(c.preferences?.showOnlineStatus) &&
          Boolean(c.lastActiveAt) &&
          Date.now() - c.lastActiveAt!.getTime() < 15 * 60_000;

        const showAge = c.preferences?.showAge ?? false;
        const age =
          showAge && c.birthYear ? currentYear - c.birthYear : undefined;

        const score =
          commonInterests.length * 3 +
          sharedLanguages.length * 2 +
          (isAvailableNow ? 2 : 0) +
          (profile.verificationStatus === 'VERIFIED' ? 1 : 0);

        const card: DiscoveryCardDto = {
          id: c.id,
          displayName: profile.displayName,
          username: profile.username,
          age,
          showAge,
          bio: profile.bio,
          photos: profile.photos.map((p) => p.url),
          interests: candidateInterests,
          commonInterests,
          languages: profile.languages,
          city: profile.city ?? undefined,
          isVerified: profile.verificationStatus === 'VERIFIED',
          isAvailableNow,
        };

        return { card, score, sharedLanguagesCount: sharedLanguages.length };
      })
      .filter(({ card, sharedLanguagesCount }) => {
        if (filter === 'shared_interests') return card.commonInterests.length > 0;
        if (filter === 'languages') return sharedLanguagesCount > 0;
        if (filter === 'available_now') return card.isAvailableNow;
        return true;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ card }) => card);

    return { items: scored };
  }
}

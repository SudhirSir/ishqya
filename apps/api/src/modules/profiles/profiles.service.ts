import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpsertProfileDto } from './dto/upsert-profile.dto';

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyProfile(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: {
        photos: { orderBy: { position: 'asc' } },
        interests: { include: { interest: true } },
      },
    });

    if (!profile) {
      throw new NotFoundException('Profile not created yet.');
    }

    return {
      ...profile,
      interests: profile.interests.map((ui) => ui.interest.name),
    };
  }

  async upsertMyProfile(userId: string, dto: UpsertProfileDto) {
    const normalizedUsername = dto.username.toLowerCase().trim();

    const existingWithUsername = await this.prisma.profile.findUnique({
      where: { username: normalizedUsername },
      select: { userId: true },
    });

    if (existingWithUsername && existingWithUsername.userId !== userId) {
      throw new ConflictException('That username is already taken.');
    }

    const interestNames = (dto.interests ?? [])
      .map((i) => i.trim())
      .filter(Boolean);
    const interestItems = interestNames
      .map((name) => ({ name, slug: toSlug(name) }))
      .filter((item) => Boolean(item.slug));

    return this.prisma.$transaction(
      async (tx) => {
        const profile = await tx.profile.upsert({
          where: { userId },
          create: {
            userId,
            displayName: dto.displayName.trim(),
            username: normalizedUsername,
            bio: dto.bio?.trim() ?? '',
            genderIdentity: dto.genderIdentity ?? null,
            languages: dto.languages ?? ['English'],
            city: dto.city?.trim() || null,
            onboardingComplete: dto.onboardingComplete ?? false,
          },
          update: {
            displayName: dto.displayName.trim(),
            username: normalizedUsername,
            ...(dto.bio !== undefined ? { bio: dto.bio.trim() } : {}),
            ...(dto.genderIdentity !== undefined
              ? { genderIdentity: dto.genderIdentity }
              : {}),
            ...(dto.languages !== undefined ? { languages: dto.languages } : {}),
            ...(dto.city !== undefined ? { city: dto.city.trim() || null } : {}),
            ...(dto.onboardingComplete !== undefined
              ? { onboardingComplete: dto.onboardingComplete }
              : {}),
          },
        });

        if (dto.interests !== undefined) {
          await tx.userInterest.deleteMany({ where: { profileId: profile.id } });

          if (interestItems.length > 0) {
            await tx.interest.createMany({
              data: interestItems.map(({ slug, name }) => ({ slug, name })),
              skipDuplicates: true,
            });
            const interests = await tx.interest.findMany({
              where: { slug: { in: interestItems.map((i) => i.slug) } },
              select: { id: true },
            });
            if (interests.length > 0) {
              await tx.userInterest.createMany({
                data: interests.map((interest) => ({
                  profileId: profile.id,
                  interestId: interest.id,
                })),
                skipDuplicates: true,
              });
            }
          }
        }

        const full = await tx.profile.findUniqueOrThrow({
          where: { id: profile.id },
          include: {
            photos: { orderBy: { position: 'asc' } },
            interests: { include: { interest: true } },
          },
        });

        return {
          ...full,
          interests: full.interests.map((ui) => ui.interest.name),
        };
      },
      { timeout: 15_000 }
    );
  }

  /**
   * Returns a privacy-filtered public profile view.
   * Never exposes phone numbers, exact birth year, or hidden attributes.
   */
  async getPublicProfile(targetUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        birthYear: true,
        lastActiveAt: true,
        preferences: true,
        profile: {
          include: {
            photos: { orderBy: { position: 'asc' } },
            interests: { include: { interest: true } },
          },
        },
      },
    });

    if (!user || !user.profile) {
      throw new NotFoundException('Profile not found.');
    }

    const prefs = user.preferences;
    const showAge = prefs?.showAge ?? false;
    const showGender = prefs?.showGender ?? false;

    const age =
      showAge && user.birthYear
        ? new Date().getFullYear() - user.birthYear
        : undefined;

    return {
      userId: user.id,
      displayName: user.profile.displayName,
      username: user.profile.username,
      bio: user.profile.bio,
      age,
      genderIdentity: showGender ? user.profile.genderIdentity : undefined,
      languages: user.profile.languages,
      city: user.profile.city ?? undefined,
      verificationStatus: user.profile.verificationStatus,
      photos: user.profile.photos.map((p) => ({
        id: p.id,
        url: p.url,
        position: p.position,
        isPrimary: p.isPrimary,
      })),
      interests: user.profile.interests.map((ui) => ui.interest.name),
    };
  }
}

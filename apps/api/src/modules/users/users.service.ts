import { Injectable, NotFoundException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        countryCode: true,
        role: true,
        status: true,
        isAgeConfirmed: true,
        createdAt: true,
        profile: {
          select: {
            id: true,
            displayName: true,
            username: true,
            verificationStatus: true,
            onboardingComplete: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  async requestAccountDeletion(userId: string) {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          status: AccountStatus.PENDING_DELETION,
          deletionRequestedAt: now,
          refreshTokenHash: null,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId,
          action: 'ACCOUNT_DELETION_REQUESTED',
          resource: 'users',
          resourceId: userId,
        },
      }),
    ]);

    return {
      status: 'PENDING_DELETION',
      deletionRequestedAt: now.toISOString(),
    };
  }
}

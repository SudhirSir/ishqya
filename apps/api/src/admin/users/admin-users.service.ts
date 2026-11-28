import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountStatus, AdminRoleCode, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { hashAdminPassword } from '../common/crypto.util';
import { ROLE_PERMISSION_MATRIX } from '../rbac/permissions';

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listPlatformUsers(params: {
    search?: string;
    status?: AccountStatus;
    verification?: VerificationStatus;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(params.page ?? 1, 1);
    const limit = Math.min(Math.max(params.limit ?? 25, 1), 100);
    const skip = (page - 1) * limit;
    const q = params.search?.trim();

    const where = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.verification
        ? { profile: { is: { verificationStatus: params.verification } } }
        : {}),
      ...(q
        ? {
            OR: [
              { id: q.length === 36 ? q : undefined },
              {
                profile: {
                  is: {
                    OR: [
                      { displayName: { contains: q, mode: 'insensitive' as const } },
                      { username: { contains: q, mode: 'insensitive' as const } },
                    ],
                  },
                },
              },
            ].filter((c) => Object.values(c).some((v) => v !== undefined)),
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          isAgeConfirmed: true,
          lastActiveAt: true,
          createdAt: true,
          profile: {
            select: {
              displayName: true,
              username: true,
              verificationStatus: true,
              onboardingComplete: true,
              city: true,
            },
          },
          subscriptions: {
            where: { status: 'ACTIVE' },
            take: 1,
            select: { planCode: true, currentPeriodEnd: true },
          },
          _count: {
            select: { reportsAgainst: true },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async moderateUserStatus(
    targetUserId: string,
    adminId: string,
    status: AccountStatus,
    reason: string
  ) {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('A reason is required for this action.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) throw new NotFoundException('User not found.');

    const shouldInvalidateSession =
      status === AccountStatus.SUSPENDED ||
      status === AccountStatus.BANNED ||
      status === AccountStatus.DELETED;

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: targetUserId },
        data: {
          status,
          ...(shouldInvalidateSession ? { refreshTokenHash: null } : {}),
        },
      }),
      this.prisma.moderationAction.create({
        data: {
          targetUserId,
          actionType: `STATUS_${status}`,
          reason: reason.trim(),
        },
      }),
      this.prisma.adminActivity.create({
        data: {
          adminId,
          action: `USER_STATUS_${status}`,
          targetEntity: 'users',
          targetId: targetUserId,
          reason: reason.trim(),
          beforeValue: { status: user.status },
          afterValue: { status },
        },
      }),
      this.prisma.auditLog.create({
        data: {
          action: `ADMIN_USER_STATUS_${status}`,
          resource: 'users',
          resourceId: targetUserId,
          metadata: { adminId, reason: reason.trim() },
        },
      }),
    ]);

    return { userId: targetUserId, status, sessionInvalidated: shouldInvalidateSession };
  }

  async listAdminAccounts() {
    const items = await this.prisma.adminUser.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { code: true, name: true } },
        mfa: { select: { enabled: true } },
      },
    });
    return { items };
  }

  async createAdminAccount(
    actorAdminId: string,
    payload: {
      email: string;
      fullName: string;
      password: string;
      roleCode: AdminRoleCode;
    }
  ) {
    const email = payload.email.toLowerCase().trim();
    const existing = await this.prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Admin account with this email already exists.');
    }

    const role = await this.prisma.adminRole.upsert({
      where: { code: payload.roleCode },
      create: {
        code: payload.roleCode,
        name: payload.roleCode.replace(/_/g, ' '),
      },
      update: {},
    });

    const created = await this.prisma.adminUser.create({
      data: {
        email,
        fullName: payload.fullName.trim(),
        passwordHash: hashAdminPassword(payload.password),
        roleId: role.id,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { code: true, name: true } },
      },
    });

    await this.prisma.adminActivity.create({
      data: {
        adminId: actorAdminId,
        action: 'ADMIN_ACCOUNT_CREATED',
        targetEntity: 'admin_users',
        targetId: created.id,
        afterValue: { email, roleCode: payload.roleCode },
      },
    });

    return created;
  }

  getRoleMatrix() {
    return { matrix: ROLE_PERMISSION_MATRIX };
  }
}

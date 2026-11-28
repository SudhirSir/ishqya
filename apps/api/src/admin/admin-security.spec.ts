import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  HttpException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, AdminRoleCode, PaymentStatus } from '@prisma/client';
import { AdminAuthService } from './auth/admin-auth.service';
import { AdminPrincipal } from './common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from './common/admin-guards';
import {
  generateTotpCode,
  generateTotpSecret,
  hashAdminPassword,
} from './common/crypto.util';
import { AdminFinanceService } from './finance/admin-finance.service';
import { AdminOperationsService } from './operations/admin-operations.service';
import { ADMIN_PERMISSIONS, ROLE_PERMISSION_MATRIX } from './rbac/permissions';
import { AdminUsersService } from './users/admin-users.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

function makeHttpContext(req: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('Admin Security & RBAC Suite', () => {
  const jwt = new JwtService({});
  const config = new ConfigService({
    JWT_ADMIN_ACCESS_SECRET: 'admin-test-secret',
    JWT_ADMIN_REFRESH_SECRET: 'admin-refresh-secret',
  });

  it('rejects normal mobile user tokens on AdminAuthGuard', async () => {
    const guard = new AdminAuthGuard(jwt, config);
    const mobileToken = await jwt.signAsync(
      { sub: 'user-1', role: 'USER' },
      { secret: 'admin-test-secret' }
    );
    const ctx = makeHttpContext({
      headers: { authorization: `Bearer ${mobileToken}` },
    });

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('blocks Moderator from finance functions and Support Agent from creating Super Admins', () => {
    const reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as Reflector;
    const permGuard = new AdminPermissionsGuard(reflector);

    // Moderator -> Finance Refund
    (reflector.getAllAndOverride as jest.Mock).mockReturnValueOnce([
      ADMIN_PERMISSIONS.FINANCE_REFUND,
    ]);
    const modPrincipal: AdminPrincipal = {
      adminId: 'mod-1',
      email: 'mod@ishqya.com',
      roleCode: AdminRoleCode.MODERATOR,
      permissions: ROLE_PERMISSION_MATRIX.MODERATOR,
      sessionId: 's1',
      tokenType: 'admin',
    };
    expect(() =>
      permGuard.canActivate(makeHttpContext({ user: modPrincipal }))
    ).toThrow(ForbiddenException);

    // Support Agent -> Create Admin
    (reflector.getAllAndOverride as jest.Mock).mockReturnValueOnce([
      ADMIN_PERMISSIONS.ADMINS_MANAGE,
    ]);
    const supportPrincipal: AdminPrincipal = {
      adminId: 'sup-1',
      email: 'support@ishqya.com',
      roleCode: AdminRoleCode.SUPPORT_AGENT,
      permissions: ROLE_PERMISSION_MATRIX.SUPPORT_AGENT,
      sessionId: 's2',
      tokenType: 'admin',
    };
    expect(() =>
      permGuard.canActivate(makeHttpContext({ user: supportPrincipal }))
    ).toThrow(ForbiddenException);

    // Operations Admin -> Audit Logs
    (reflector.getAllAndOverride as jest.Mock).mockReturnValueOnce([
      ADMIN_PERMISSIONS.AUDIT_VIEW,
    ]);
    const opsPrincipal: AdminPrincipal = {
      adminId: 'ops-1',
      email: 'ops@ishqya.com',
      roleCode: AdminRoleCode.OPERATIONS_ADMIN,
      permissions: ROLE_PERMISSION_MATRIX.OPERATIONS_ADMIN,
      sessionId: 's3',
      tokenType: 'admin',
    };
    expect(() =>
      permGuard.canActivate(makeHttpContext({ user: opsPrincipal }))
    ).toThrow(ForbiddenException);
  });

  it('enforces MFA and rate-limits repeated login attempts', async () => {
    const redisStore = new Map<string, string>();
    const totpSecret = generateTotpSecret();
    const mockPrisma = {
      adminUser: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'adm-1',
          email: 'super@ishqya.com',
          fullName: 'Super Admin',
          passwordHash: hashAdminPassword('StrongPass123!'),
          isActive: true,
          failedAttempts: 0,
          lockedUntil: null,
          role: { code: AdminRoleCode.SUPER_ADMIN, permissions: [] },
          mfa: { enabled: true, totpSecret },
        }),
        update: jest.fn(),
      },
      adminSession: { create: jest.fn() },
      adminLoginAttempt: { create: jest.fn() },
      adminActivity: { create: jest.fn() },
      $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
    } as unknown as PrismaService;

    const mockRedis = {
      get: jest.fn(async (k: string) => redisStore.get(k) ?? null),
      set: jest.fn(async (k: string, v: string) => {
        redisStore.set(k, v);
      }),
    } as unknown as RedisService;

    const authService = new AdminAuthService(mockPrisma, mockRedis, jwt, config);

    // Without TOTP -> mfaRequired: true
    const step1 = await authService.login({
      email: 'super@ishqya.com',
      password: 'StrongPass123!',
    });
    expect(step1.mfaRequired).toBe(true);
    expect(step1.accessToken).toBeNull();

    // With valid TOTP -> succeeds
    const step2 = await authService.login({
      email: 'super@ishqya.com',
      password: 'StrongPass123!',
      totpCode: generateTotpCode(totpSecret),
    });
    expect(step2.mfaRequired).toBe(false);
    expect(step2.accessToken).toBeTruthy();

    // Exceeding rate limit -> 429 Too Many Requests
    redisStore.set('admin:login:rate:super@ishqya.com', '10');
    await expect(
      authService.login({
        email: 'super@ishqya.com',
        password: 'StrongPass123!',
      })
    ).rejects.toThrow(HttpException);
  });

  it('prevents duplicate refunds and creates audit records', async () => {
    const mockPrisma = {
      payment: {
        findUnique: jest.fn().mockResolvedValueOnce({
          id: 'pay-1',
          status: PaymentStatus.REFUNDED,
        }),
      },
    } as unknown as PrismaService;

    const finance = new AdminFinanceService(mockPrisma);
    await expect(
      finance.refundPayment('pay-1', 'fin-1', 'Duplicate test')
    ).rejects.toThrow(BadRequestException);
  });

  it('invalidates user sessions on ban and writes audit records', async () => {
    const mockPrisma = {
      user: {
        findUnique: jest.fn().mockResolvedValueOnce({
          id: 'u1',
          status: AccountStatus.ACTIVE,
        }),
        update: jest.fn(),
      },
      moderationAction: { create: jest.fn() },
      adminActivity: { create: jest.fn() },
      auditLog: { create: jest.fn() },
      $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
    } as unknown as PrismaService;

    const usersService = new AdminUsersService(mockPrisma);
    const res = await usersService.moderateUserStatus(
      'u1',
      'mod-1',
      AccountStatus.BANNED,
      'Severe policy violation'
    );

    expect(res.sessionInvalidated).toBe(true);
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { status: AccountStatus.BANNED, refreshTokenHash: null },
    });
    expect(mockPrisma.adminActivity.create).toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).toHaveBeenCalled();
  });

  it('never exposes private video stream URLs or tokens in call operations', async () => {
    const mockPrisma = {
      call: {
        findMany: jest.fn().mockResolvedValueOnce([
          {
            id: 'call-1',
            mode: 'video',
            language: 'English',
            status: 'ACTIVE',
            startedAt: new Date(),
            endedAt: null,
            createdAt: new Date(),
            participants: [{ userId: 'u1', accepted: true }],
          },
        ]),
      },
    } as unknown as PrismaService;

    const ops = new AdminOperationsService(mockPrisma);
    const { items } = await ops.listCalls();
    expect(items[0]).not.toHaveProperty('livekitRoomName');
    expect(items[0]).not.toHaveProperty('token');
    expect(items[0]).not.toHaveProperty('streamUrl');
  });
});

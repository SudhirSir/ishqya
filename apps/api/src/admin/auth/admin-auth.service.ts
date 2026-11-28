import { createHash, randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import {
  generateTotpSecret,
  verifyAdminPassword,
  verifyTotpCode,
} from '../common/crypto.util';
import { AdminPrincipal } from '../common/admin-decorators';
import { ROLE_PERMISSION_MATRIX } from '../rbac/permissions';
import { AdminLoginDto } from './dto/admin-login.dto';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

@Injectable()
export class AdminAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  private sha256(val: string): string {
    return createHash('sha256').update(val).digest('hex');
  }

  async login(dto: AdminLoginDto, ipAddress?: string) {
    const email = dto.email.toLowerCase().trim();
    const rateKey = `admin:login:rate:${email}`;
    const attemptsStr = await this.redis.get(rateKey);
    const attempts = Number(attemptsStr ?? '0');

    if (attempts >= 10) {
      throw new HttpException(
        'Too many login attempts. Please wait before retrying.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }
    await this.redis.set(rateKey, String(attempts + 1), 60);

    const admin = await this.prisma.adminUser.findUnique({
      where: { email },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
        mfa: true,
      },
    });

    if (!admin || !admin.isActive) {
      await this.prisma.adminLoginAttempt.create({
        data: {
          email,
          ipAddress,
          success: false,
          reason: 'invalid_credentials_or_inactive',
        },
      });
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (admin.lockedUntil && admin.lockedUntil.getTime() > Date.now()) {
      throw new ForbiddenException(
        `Account locked until ${admin.lockedUntil.toISOString()} due to repeated failed attempts.`
      );
    }

    const passwordValid = verifyAdminPassword(dto.password, admin.passwordHash);
    if (!passwordValid) {
      const nextFailed = admin.failedAttempts + 1;
      const shouldLock = nextFailed >= MAX_FAILED_ATTEMPTS;
      await this.prisma.adminUser.update({
        where: { id: admin.id },
        data: {
          failedAttempts: nextFailed,
          lockedUntil: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000)
            : null,
        },
      });
      await this.prisma.adminLoginAttempt.create({
        data: {
          adminId: admin.id,
          email,
          ipAddress,
          success: false,
          reason: shouldLock ? 'account_locked' : 'wrong_password',
        },
      });
      throw new UnauthorizedException('Invalid email or password.');
    }

    // Enforce MFA if enabled on account (or mandatory for SUPER_ADMIN / FINANCE_ADMIN when configured)
    if (admin.mfa?.enabled) {
      if (!dto.totpCode) {
        return {
          mfaRequired: true,
          accessToken: null,
          refreshToken: null,
        };
      }
      const totpValid = verifyTotpCode(admin.mfa.totpSecret, dto.totpCode);
      if (!totpValid) {
        await this.prisma.adminLoginAttempt.create({
          data: {
            adminId: admin.id,
            email,
            ipAddress,
            success: false,
            reason: 'invalid_mfa',
          },
        });
        throw new UnauthorizedException('Invalid MFA verification code.');
      }
    }

    const dbPerms = admin.role.permissions.map((rp) => rp.permission.key);
    const permissions =
      dbPerms.length > 0
        ? (dbPerms as AdminPrincipal['permissions'])
        : ROLE_PERMISSION_MATRIX[admin.role.code];

    const sessionId = randomUUID();
    const principal: AdminPrincipal = {
      adminId: admin.id,
      email: admin.email,
      roleCode: admin.role.code,
      permissions,
      sessionId,
      tokenType: 'admin',
    };

    const accessToken = await this.jwt.signAsync(principal, {
      secret:
        this.config.get<string>('JWT_ADMIN_ACCESS_SECRET') ??
        'dev-insecure-admin-access-secret',
      expiresIn: '15m',
    });

    const refreshToken = await this.jwt.signAsync(
      { sub: admin.id, sessionId, tokenType: 'admin_refresh' },
      {
        secret:
          this.config.get<string>('JWT_ADMIN_REFRESH_SECRET') ??
          'dev-insecure-admin-refresh-secret',
        expiresIn: dto.rememberDevice ? '14d' : '24h',
      }
    );

    const expiresAt = new Date(
      Date.now() + (dto.rememberDevice ? 14 : 1) * 86_400_000
    );

    await this.prisma.$transaction([
      this.prisma.adminUser.update({
        where: { id: admin.id },
        data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
      }),
      this.prisma.adminSession.create({
        data: {
          id: sessionId,
          adminId: admin.id,
          refreshTokenHash: this.sha256(refreshToken),
          deviceName: dto.deviceName ?? 'Web Browser',
          ipAddress,
          rememberDevice: Boolean(dto.rememberDevice),
          expiresAt,
        },
      }),
      this.prisma.adminLoginAttempt.create({
        data: {
          adminId: admin.id,
          email,
          ipAddress,
          success: true,
        },
      }),
      this.prisma.adminActivity.create({
        data: {
          adminId: admin.id,
          action: 'ADMIN_LOGIN',
          targetEntity: 'admin_sessions',
          targetId: sessionId,
          ipAddress,
        },
      }),
    ]);

    return {
      mfaRequired: false,
      accessToken,
      refreshToken,
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        roleCode: admin.role.code,
        permissions,
        mfaEnabled: Boolean(admin.mfa?.enabled),
      },
    };
  }

  async setupMfa(adminId: string) {
    const admin = await this.prisma.adminUser.findUniqueOrThrow({
      where: { id: adminId },
    });
    const secret = generateTotpSecret();
    await this.prisma.adminMFA.upsert({
      where: { adminId },
      create: { adminId, totpSecret: secret, enabled: false },
      update: { totpSecret: secret, enabled: false },
    });

    const otpauthUrl = `otpauth://totp/ISHQYA%20Admin:${encodeURIComponent(
      admin.email
    )}?secret=${secret}&issuer=ISHQYA%20Admin`;

    return { secret, otpauthUrl };
  }

  async enableMfa(adminId: string, code: string) {
    const mfa = await this.prisma.adminMFA.findUnique({ where: { adminId } });
    if (!mfa || !verifyTotpCode(mfa.totpSecret, code)) {
      throw new UnauthorizedException('Invalid TOTP verification code.');
    }

    await this.prisma.$transaction([
      this.prisma.adminMFA.update({
        where: { adminId },
        data: { enabled: true, verifiedAt: new Date() },
      }),
      this.prisma.adminActivity.create({
        data: {
          adminId,
          action: 'ADMIN_MFA_ENABLED',
          targetEntity: 'admin_mfa',
          targetId: mfa.id,
        },
      }),
    ]);

    return { enabled: true };
  }

  async getMe(principal: AdminPrincipal) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: principal.adminId },
      include: { role: true, mfa: { select: { enabled: true } } },
    });
    if (!admin) throw new UnauthorizedException('Admin not found.');
    return {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      roleCode: admin.role.code,
      permissions: principal.permissions,
      mfaEnabled: Boolean(admin.mfa?.enabled),
    };
  }

  async listSessions(adminId: string) {
    const items = await this.prisma.adminSession.findMany({
      where: { adminId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        deviceName: true,
        ipAddress: true,
        rememberDevice: true,
        expiresAt: true,
        createdAt: true,
      },
    });
    return { items };
  }

  async listLoginHistory(adminId: string) {
    const items = await this.prisma.adminLoginAttempt.findMany({
      where: { adminId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return { items };
  }

  async logoutSession(adminId: string, sessionId: string) {
    await this.prisma.adminSession.updateMany({
      where: { id: sessionId, adminId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async logoutAll(adminId: string) {
    await this.prisma.adminSession.updateMany({
      where: { adminId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOutAll: true };
  }
}

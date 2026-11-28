import { createHash, randomInt } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private toE164(countryCode: string, phoneNumber: string): string {
    const cleanDigits = phoneNumber.replace(/[^0-9]/g, '');
    return `${countryCode}${cleanDigits}`;
  }

  private assertAdultAge(birthYear?: number, isAgeConfirmed?: boolean): void {
    if (birthYear !== undefined) {
      const age = new Date().getFullYear() - birthYear;
      if (age < 18) {
        throw new ForbiddenException(
          'ISHQYA is strictly for adults aged 18 and above.'
        );
      }
    }
    if (isAgeConfirmed === false) {
      throw new ForbiddenException('18+ age confirmation is required.');
    }
  }

  async requestOtp(dto: RequestOtpDto): Promise<{
    sent: boolean;
    expiresInSeconds: number;
    devOtp?: string;
  }> {
    this.assertAdultAge(dto.birthYear, dto.isAgeConfirmed);

    const phoneE164 = this.toE164(dto.countryCode, dto.phoneNumber);
    const rateKey = `otp:rate:${phoneE164}`;
    const alreadySent = await this.redis.get(rateKey);
    if (alreadySent) {
      throw new HttpException(
        'Please wait before requesting another verification code.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    const code = String(randomInt(100000, 999999));
    await this.redis.set(`otp:code:${phoneE164}`, this.sha256(code), 300);
    await this.redis.set(rateKey, '1', 30);

    const isProd = this.config.get<string>('NODE_ENV') === 'production';
    this.logger.log(`OTP issued for ${phoneE164.slice(0, 5)}***`);

    return {
      sent: true,
      expiresInSeconds: 300,
      ...(isProd ? {} : { devOtp: code }),
    };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{
    accessToken: string;
    refreshToken: string;
    isNewUser: boolean;
    user: {
      id: string;
      role: UserRole;
      isAgeConfirmed: boolean;
      onboardingComplete: boolean;
    };
  }> {
    this.assertAdultAge(dto.birthYear, dto.isAgeConfirmed);

    const phoneE164 = this.toE164(dto.countryCode, dto.phoneNumber);
    const codeKey = `otp:code:${phoneE164}`;
    const expectedHash = await this.redis.get(codeKey);

    if (!expectedHash || expectedHash !== this.sha256(dto.code)) {
      throw new UnauthorizedException('Invalid or expired verification code.');
    }

    await this.redis.del(codeKey);

    let user = await this.prisma.user.findUnique({
      where: { phoneE164 },
      include: { profile: { select: { onboardingComplete: true } } },
    });

    let isNewUser = false;
    if (!user) {
      if (!dto.isAgeConfirmed || !dto.birthYear) {
        throw new BadRequestException(
          '18+ age confirmation and birth year are required to create an account.'
        );
      }
      isNewUser = true;
      user = await this.prisma.user.create({
        data: {
          countryCode: dto.countryCode,
          phoneNumber: dto.phoneNumber,
          phoneE164,
          birthYear: dto.birthYear,
          isAgeConfirmed: true,
        },
        include: { profile: { select: { onboardingComplete: true } } },
      });
    } else if (user.status === AccountStatus.SUSPENDED) {
      throw new ForbiddenException('This account has been suspended.');
    } else if (user.status === AccountStatus.DELETED) {
      throw new ForbiddenException('This account has been deleted.');
    }

    const tokens = await this.issueTokens(user.id, user.role);

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: isNewUser ? 'USER_REGISTERED' : 'USER_LOGGED_IN',
        resource: 'users',
        resourceId: user.id,
      },
    });

    return {
      ...tokens,
      isNewUser,
      user: {
        id: user.id,
        role: user.role,
        isAgeConfirmed: user.isAgeConfirmed,
        onboardingComplete: user.profile?.onboardingComplete ?? false,
      },
    };
  }

  async refreshTokens(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    let payload: { sub: string; role: UserRole };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret:
          this.config.get<string>('JWT_REFRESH_SECRET') ??
          'dev-insecure-refresh-secret',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (
      !user ||
      !user.refreshTokenHash ||
      user.refreshTokenHash !== this.sha256(refreshToken)
    ) {
      throw new UnauthorizedException('Refresh session is no longer valid.');
    }

    return this.issueTokens(user.id, user.role);
  }

  async logout(userId: string): Promise<{ success: boolean }> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });

    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'USER_LOGGED_OUT',
        resource: 'users',
        resourceId: userId,
      },
    });

    return { success: true };
  }

  private async issueTokens(
    userId: string,
    role: UserRole
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: userId, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret:
          this.config.get<string>('JWT_ACCESS_SECRET') ??
          'dev-insecure-access-secret',
        expiresIn: '15m',
      }),
      this.jwt.signAsync(payload, {
        secret:
          this.config.get<string>('JWT_REFRESH_SECRET') ??
          'dev-insecure-refresh-secret',
        expiresIn: '30d',
      }),
    ]);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        refreshTokenHash: this.sha256(refreshToken),
        lastActiveAt: new Date(),
      },
    });

    return { accessToken, refreshToken };
  }
}

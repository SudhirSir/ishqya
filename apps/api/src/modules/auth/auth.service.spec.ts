import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

describe('AuthService', () => {
  let service: AuthService;
  let redisStore: Map<string, string>;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockRedis = {
    get: jest.fn(async (k: string) => redisStore.get(k) ?? null),
    set: jest.fn(async (k: string, v: string) => {
      redisStore.set(k, v);
    }),
    del: jest.fn(async (k: string) => {
      redisStore.delete(k);
    }),
  } as unknown as RedisService;

  const mockJwt = new JwtService({});
  const mockConfig = new ConfigService({
    NODE_ENV: 'test',
    JWT_ACCESS_SECRET: 'test-access-secret',
    JWT_REFRESH_SECRET: 'test-refresh-secret',
  });

  beforeEach(() => {
    redisStore = new Map();
    jest.clearAllMocks();
    service = new AuthService(mockPrisma, mockRedis, mockJwt, mockConfig);
  });

  it('rejects underage users during OTP request', async () => {
    const currentYear = new Date().getFullYear();
    await expect(
      service.requestOtp({
        countryCode: '+91',
        phoneNumber: '9876543210',
        birthYear: currentYear - 17,
        isAgeConfirmed: true,
      })
    ).rejects.toThrow(ForbiddenException);
  });

  it('issues OTP, verifies it, and returns JWT tokens for an adult user', async () => {
    const currentYear = new Date().getFullYear();
    const res = await service.requestOtp({
      countryCode: '+91',
      phoneNumber: '9876543210',
      birthYear: currentYear - 24,
      isAgeConfirmed: true,
    });

    expect(res.sent).toBe(true);
    expect(res.devOtp).toMatch(/^\d{6}$/);

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce(null);
    (mockPrisma.user.create as jest.Mock).mockResolvedValueOnce({
      id: '11111111-1111-1111-1111-111111111111',
      role: 'USER',
      isAgeConfirmed: true,
      profile: null,
    });

    const auth = await service.verifyOtp({
      countryCode: '+91',
      phoneNumber: '9876543210',
      code: res.devOtp!,
      birthYear: currentYear - 24,
      isAgeConfirmed: true,
    });

    expect(auth.isNewUser).toBe(true);
    expect(auth.accessToken).toBeTruthy();
    expect(auth.refreshToken).toBeTruthy();
  });

  it('rejects invalid OTP codes', async () => {
    await expect(
      service.verifyOtp({
        countryCode: '+91',
        phoneNumber: '9876543210',
        code: '000000',
      })
    ).rejects.toThrow(UnauthorizedException);
  });
});

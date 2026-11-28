import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { LikesService } from './likes.service';

describe('LikesService', () => {
  const mockTx = {
    like: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  const mockPrisma = {
    user: { findUnique: jest.fn() },
    block: { findFirst: jest.fn() },
    pass: { upsert: jest.fn() },
    $transaction: jest.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
  } as unknown as PrismaService;

  const mockMatching = {
    createMutualMatch: jest.fn(),
  } as unknown as MatchingService;

  let service: LikesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LikesService(mockPrisma, mockMatching);
  });

  it('rejects liking your own profile', async () => {
    await expect(service.likeUser('u1', 'u1')).rejects.toThrow(
      BadRequestException
    );
  });

  it('rejects liking a blocked user', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'u2',
      status: AccountStatus.ACTIVE,
      isAgeConfirmed: true,
    });
    (mockPrisma.block.findFirst as jest.Mock).mockResolvedValueOnce({ id: 'b1' });

    await expect(service.likeUser('u1', 'u2')).rejects.toThrow(
      ForbiddenException
    );
  });

  it('returns matched: false for one-way like and matched: true for reciprocal like', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u2',
      status: AccountStatus.ACTIVE,
      isAgeConfirmed: true,
    });
    (mockPrisma.block.findFirst as jest.Mock).mockResolvedValue(null);

    // One-way like
    mockTx.like.findUnique.mockResolvedValueOnce(null);
    const first = await service.likeUser('u1', 'u2');
    expect(first.matched).toBe(false);
    expect(mockMatching.createMutualMatch).not.toHaveBeenCalled();

    // Reciprocal like
    mockTx.like.findUnique.mockResolvedValueOnce({ id: 'like-21' });
    (mockMatching.createMutualMatch as jest.Mock).mockResolvedValueOnce({
      id: 'match-12',
    });
    const second = await service.likeUser('u1', 'u2', true);
    expect(second.matched).toBe(true);
    expect(second.match).toEqual({ id: 'match-12' });
  });
});

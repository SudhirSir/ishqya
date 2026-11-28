import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { ConnectionsService } from './connections.service';

describe('ConnectionsService', () => {
  const mockPrisma = {
    match: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    block: { upsert: jest.fn(), deleteMany: jest.fn() },
    auditLog: { create: jest.fn() },
    report: { create: jest.fn() },
    $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
  } as unknown as PrismaService;

  const mockMatching = {
    canonicalPair: (a: string, b: string) => (a < b ? [a, b] : [b, a]),
  } as unknown as MatchingService;

  let service: ConnectionsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ConnectionsService(mockPrisma, mockMatching);
  });

  it('prevents non-participants from unmatching', async () => {
    (mockPrisma.match.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'm1',
      userAId: 'u1',
      userBId: 'u2',
      isActive: true,
    });

    await expect(service.unmatch('m1', 'u3')).rejects.toThrow(
      ForbiddenException
    );
  });

  it('blocks user and deactivates active match transactionally', async () => {
    const res = await service.blockUser('u1', 'u2', 'spam');
    expect(res).toEqual({ blocked: true, targetUserId: 'u2' });
    expect(mockPrisma.block.upsert).toHaveBeenCalled();
    expect(mockPrisma.match.updateMany).toHaveBeenCalled();
  });

  it('rejects self-report', async () => {
    await expect(
      service.reportUser('u1', 'u1', { category: 'spam' })
    ).rejects.toThrow(BadRequestException);
  });
});

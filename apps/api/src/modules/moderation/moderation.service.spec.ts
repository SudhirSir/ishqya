import { AccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ModerationService } from './moderation.service';

describe('ModerationService', () => {
  const mockPrisma = {
    user: { update: jest.fn(), count: jest.fn(), findMany: jest.fn() },
    report: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    verificationRecord: { count: jest.fn() },
    room: { count: jest.fn() },
    match: { count: jest.fn() },
    moderationAction: { create: jest.fn() },
    auditLog: { create: jest.fn(), findMany: jest.fn() },
    $transaction: jest.fn((ops: unknown) =>
      Array.isArray(ops) ? Promise.all(ops) : (ops as (tx: unknown) => unknown)(mockPrisma)
    ),
  } as unknown as PrismaService;

  let service: ModerationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ModerationService(mockPrisma);
  });

  it('suspends a user, clears refresh token, and writes moderation + audit logs', async () => {
    const res = await service.suspendUser('u1', 'admin-1', 'Harassment');
    expect(res).toEqual({ suspended: true, targetUserId: 'u1' });
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { status: AccountStatus.SUSPENDED, refreshTokenHash: null },
    });
    expect(mockPrisma.moderationAction.create).toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).toHaveBeenCalled();
  });
});

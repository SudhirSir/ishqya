import { VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { VerificationService } from './verification.service';

describe('VerificationService', () => {
  const mockTx = {
    verificationRecord: {
      create: jest.fn(),
      update: jest.fn(),
    },
    profile: { updateMany: jest.fn() },
    auditLog: { create: jest.fn() },
  };

  const mockPrisma = {
    verificationRecord: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
  } as unknown as PrismaService;

  let service: VerificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new VerificationService(mockPrisma);
  });

  it('approves pending verification and updates profile status + audit log', async () => {
    (mockPrisma.verificationRecord.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'rec-1',
      userId: 'user-1',
      notes: null,
    });
    mockTx.verificationRecord.update.mockResolvedValueOnce({
      id: 'rec-1',
      status: VerificationStatus.VERIFIED,
    });

    const res = await service.review('rec-1', 'mod-1', {
      decision: 'VERIFIED',
      notes: 'Clear liveness check',
    });

    expect(res.status).toBe(VerificationStatus.VERIFIED);
    expect(mockTx.profile.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: { verificationStatus: VerificationStatus.VERIFIED },
    });
    expect(mockTx.auditLog.create).toHaveBeenCalled();
  });
});

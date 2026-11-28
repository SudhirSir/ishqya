import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WalletService } from './wallet.service';

describe('WalletService', () => {
  const mockTx = {
    wallet: { upsert: jest.fn(), update: jest.fn() },
    walletTransaction: { create: jest.fn() },
  };

  const mockPrisma = {
    wallet: { upsert: jest.fn() },
    walletTransaction: { findUnique: jest.fn() },
    $transaction: jest.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
  } as unknown as PrismaService;

  let service: WalletService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new WalletService(mockPrisma);
  });

  it('rejects spending more than verified wallet balance', async () => {
    (mockPrisma.walletTransaction.findUnique as jest.Mock).mockResolvedValueOnce(
      null
    );
    mockTx.wallet.upsert.mockResolvedValueOnce({
      id: 'w1',
      balanceMinor: 100,
    });

    await expect(service.spend('u1', 500, 'idem-w1', 'boost')).rejects.toThrow(
      BadRequestException
    );
  });
});

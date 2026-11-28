import { BadRequestException } from '@nestjs/common';
import { PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  const mockTx = {
    payment: { update: jest.fn() },
    subscription: { create: jest.fn() },
    auditLog: { create: jest.fn() },
  };

  const mockPrisma = {
    payment: { findUnique: jest.fn(), create: jest.fn(), findMany: jest.fn() },
    $transaction: jest.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
  } as unknown as PrismaService;

  let service: PaymentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PaymentsService(mockPrisma);
  });

  it('returns existing payment on duplicate idempotencyKey checkout', async () => {
    (mockPrisma.payment.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'pay-1',
      idempotencyKey: 'idem-1',
      status: PaymentStatus.PENDING,
    });

    const res = await service.createCheckout('u1', 'ishqya_plus_monthly', 'idem-1');
    expect(res.id).toBe('pay-1');
    expect(mockPrisma.payment.create).not.toHaveBeenCalled();
  });

  it('prevents double-fulfillment when verifyAndFulfillPayment is retried', async () => {
    (mockPrisma.payment.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'pay-1',
      status: PaymentStatus.SUCCEEDED,
    });

    const res = await service.verifyAndFulfillPayment('idem-1', 'rzp_123');
    expect(res.alreadyProcessed).toBe(true);
    expect(mockTx.subscription.create).not.toHaveBeenCalled();
  });

  it('rejects refunding a non-succeeded payment', async () => {
    (mockPrisma.payment.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'pay-1',
      status: PaymentStatus.PENDING,
    });

    await expect(service.refundPayment('pay-1', 'admin-1')).rejects.toThrow(
      BadRequestException
    );
  });
});

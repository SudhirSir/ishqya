import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentStatus, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminFinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(Date.now() - 30 * 86_400_000);

    const [
      totalAgg,
      dailyAgg,
      monthlyAgg,
      activeSubs,
      expiredSubs,
      failedPayments,
      pendingPayments,
      refundedPayments,
    ] = await Promise.all([
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCEEDED },
        _sum: { amountMinor: true },
      }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCEEDED, createdAt: { gte: todayStart } },
        _sum: { amountMinor: true },
      }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCEEDED, createdAt: { gte: monthStart } },
        _sum: { amountMinor: true },
      }),
      this.prisma.subscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.subscription.count({
        where: { status: SubscriptionStatus.EXPIRED },
      }),
      this.prisma.payment.count({ where: { status: PaymentStatus.FAILED } }),
      this.prisma.payment.count({ where: { status: PaymentStatus.PENDING } }),
      this.prisma.payment.count({ where: { status: PaymentStatus.REFUNDED } }),
    ]);

    return {
      totalRevenueMinor: totalAgg._sum.amountMinor ?? 0,
      dailyRevenueMinor: dailyAgg._sum.amountMinor ?? 0,
      monthlyRevenueMinor: monthlyAgg._sum.amountMinor ?? 0,
      activeSubscriptions: activeSubs,
      expiredSubscriptions: expiredSubs,
      failedPayments,
      pendingPayments,
      refundedPayments,
    };
  }

  async listPayments(status?: PaymentStatus) {
    const items = await this.prisma.payment.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { items };
  }

  async listSubscriptions(status?: SubscriptionStatus) {
    const items = await this.prisma.subscription.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { items };
  }

  async refundPayment(paymentId: string, adminId: string, reason: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) throw new NotFoundException('Payment not found.');

    if (payment.status === PaymentStatus.REFUNDED) {
      throw new BadRequestException('Payment has already been refunded.');
    }
    if (payment.status !== PaymentStatus.SUCCEEDED) {
      throw new BadRequestException('Only succeeded payments can be refunded.');
    }

    return this.prisma.$transaction(async (tx) => {
      const refunded = await tx.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.REFUNDED },
      });

      await tx.adminActivity.create({
        data: {
          adminId,
          action: 'PAYMENT_REFUNDED',
          targetEntity: 'payments',
          targetId: paymentId,
          reason: reason?.trim() || 'Admin refund',
          beforeValue: { status: payment.status },
          afterValue: { status: PaymentStatus.REFUNDED },
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'ADMIN_PAYMENT_REFUNDED',
          resource: 'payments',
          resourceId: paymentId,
          metadata: { adminId, amountMinor: payment.amountMinor, reason },
        },
      });

      return refunded;
    });
  }

  async exportPaymentsCsv(): Promise<string> {
    const payments = await this.prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    const header = 'id,userId,provider,amountMinor,currency,status,createdAt';
    const rows = payments.map(
      (p) =>
        `${p.id},${p.userId},${p.provider},${p.amountMinor},${p.currency},${p.status},${p.createdAt.toISOString()}`
    );
    return [header, ...rows].join('\n');
  }
}

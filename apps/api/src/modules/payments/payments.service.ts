import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentStatus, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PREMIUM_PLANS } from '../subscriptions/subscriptions.service';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async createCheckout(
    userId: string,
    planCode: string,
    idempotencyKey: string,
    provider = 'razorpay'
  ) {
    const plan = PREMIUM_PLANS.find((p) => p.code === planCode);
    if (!plan) {
      throw new BadRequestException('Unknown subscription plan.');
    }

    const existing = await this.prisma.payment.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.payment.create({
      data: {
        userId,
        idempotencyKey,
        provider,
        amountMinor: plan.priceMinor,
        currency: plan.currency,
        status: PaymentStatus.PENDING,
        metadata: { planCode: plan.code, intervalDays: plan.intervalDays },
      },
    });
  }

  async verifyAndFulfillPayment(
    idempotencyKey: string,
    providerPaymentId: string
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { idempotencyKey },
    });
    if (!payment) {
      throw new NotFoundException('Payment record not found.');
    }

    if (payment.status === PaymentStatus.SUCCEEDED) {
      return { alreadyProcessed: true, payment };
    }

    const meta = (payment.metadata ?? {}) as {
      planCode?: string;
      intervalDays?: number;
    };
    const intervalDays = meta.intervalDays ?? 30;
    const now = new Date();
    const end = new Date(now.getTime() + intervalDays * 86_400_000);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.SUCCEEDED,
          providerPaymentId,
        },
      });

      const sub = await tx.subscription.create({
        data: {
          userId: payment.userId,
          planCode: meta.planCode ?? 'ishqya_plus_monthly',
          provider: payment.provider,
          providerSubId: providerPaymentId,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodStart: now,
          currentPeriodEnd: end,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: payment.userId,
          action: 'PAYMENT_VERIFIED',
          resource: 'payments',
          resourceId: payment.id,
          metadata: { providerPaymentId, amountMinor: payment.amountMinor },
        },
      });

      return { alreadyProcessed: false, payment: updated, subscription: sub };
    });
  }

  async refundPayment(paymentId: string, actorUserId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }
    if (payment.status !== PaymentStatus.SUCCEEDED) {
      throw new BadRequestException('Only succeeded payments can be refunded.');
    }

    return this.prisma.$transaction(async (tx) => {
      const refunded = await tx.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.REFUNDED },
      });

      await tx.auditLog.create({
        data: {
          userId: actorUserId,
          action: 'PAYMENT_REFUNDED',
          resource: 'payments',
          resourceId: paymentId,
        },
      });

      return refunded;
    });
  }

  async getHistory(userId: string) {
    const items = await this.prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { items };
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export const PREMIUM_PLANS = [
  {
    code: 'ishqya_plus_monthly',
    name: 'ISHQYA Plus (Monthly)',
    priceMinor: 29900,
    currency: 'INR',
    intervalDays: 30,
    features: [
      'Unlimited Discovery likes',
      '5 Super Likes per week',
      '1 Profile Boost per month',
      'Advanced language & intent filters',
    ],
  },
  {
    code: 'ishqya_plus_quarterly',
    name: 'ISHQYA Plus (3 Months)',
    priceMinor: 69900,
    currency: 'INR',
    intervalDays: 90,
    features: [
      'Everything in Monthly',
      'Priority Random Video Chat matching',
      '3 Profile Boosts total',
    ],
  },
] as const;

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  getPlans() {
    return { items: PREMIUM_PLANS };
  }

  async getMySubscription(userId: string) {
    const active = await this.prisma.subscription.findFirst({
      where: { userId, status: SubscriptionStatus.ACTIVE },
      orderBy: { currentPeriodEnd: 'desc' },
    });
    return { subscription: active };
  }

  async cancelMySubscription(userId: string) {
    const active = await this.prisma.subscription.findFirst({
      where: { userId, status: SubscriptionStatus.ACTIVE },
    });
    if (!active) {
      throw new NotFoundException('No active subscription found.');
    }
    return this.prisma.subscription.update({
      where: { id: active.id },
      data: { status: SubscriptionStatus.CANCELLED },
    });
  }
}

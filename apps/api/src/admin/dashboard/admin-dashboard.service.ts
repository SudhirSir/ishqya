import { Injectable } from '@nestjs/common';
import { AccountStatus, CallStatus, PaymentStatus, ReportStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private resolveStartDate(range: string, from?: string): Date {
    if (range === 'custom' && from) {
      const parsed = new Date(from);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const now = Date.now();
    switch (range) {
      case 'today': {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
      }
      case '90d':
        return new Date(now - 90 * 86_400_000);
      case '30d':
        return new Date(now - 30 * 86_400_000);
      case '7d':
      default:
        return new Date(now - 7 * 86_400_000);
    }
  }

  async getOverview(range = '7d', from?: string) {
    const startDate = this.resolveStartDate(range, from);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(Date.now() - 30 * 86_400_000);

    const [
      totalUsers,
      activeUsersToday,
      mau,
      newRegistrations,
      activeCalls,
      completedCalls,
      totalMatches,
      pendingReports,
      revenueAgg,
      recentUsers,
      recentCalls,
      recentPayments,
    ] = await Promise.all([
      this.prisma.user.count({ where: { status: { not: AccountStatus.DELETED } } }),
      this.prisma.user.count({ where: { lastActiveAt: { gte: todayStart } } }),
      this.prisma.user.count({ where: { lastActiveAt: { gte: monthStart } } }),
      this.prisma.user.count({ where: { createdAt: { gte: startDate } } }),
      this.prisma.call.count({ where: { status: CallStatus.ACTIVE } }),
      this.prisma.call.count({
        where: { status: CallStatus.ENDED, createdAt: { gte: startDate } },
      }),
      this.prisma.match.count({
        where: { isActive: true, createdAt: { gte: startDate } },
      }),
      this.prisma.report.count({
        where: {
          status: {
            in: [ReportStatus.OPEN, ReportStatus.SUBMITTED, ReportStatus.UNDER_REVIEW],
          },
        },
      }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCEEDED, createdAt: { gte: startDate } },
        _sum: { amountMinor: true },
      }),
      this.prisma.user.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
      this.prisma.call.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
      this.prisma.payment.findMany({
        where: { status: PaymentStatus.SUCCEEDED, createdAt: { gte: startDate } },
        select: { createdAt: true, amountMinor: true },
      }),
    ]);

    const dayBuckets = new Map<
      string,
      { date: string; registrations: number; calls: number; revenueInr: number }
    >();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      dayBuckets.set(key, { date: key, registrations: 0, calls: 0, revenueInr: 0 });
    }

    for (const u of recentUsers) {
      const key = u.createdAt.toISOString().slice(0, 10);
      const b = dayBuckets.get(key);
      if (b) b.registrations += 1;
    }
    for (const c of recentCalls) {
      const key = c.createdAt.toISOString().slice(0, 10);
      const b = dayBuckets.get(key);
      if (b) b.calls += 1;
    }
    for (const p of recentPayments) {
      const key = p.createdAt.toISOString().slice(0, 10);
      const b = dayBuckets.get(key);
      if (b) b.revenueInr += Math.round(p.amountMinor / 100);
    }

    return {
      kpis: {
        totalUsers,
        activeUsersToday,
        dau: activeUsersToday,
        mau,
        newRegistrations,
        activeCalls,
        completedCalls,
        totalMatches,
        pendingReports,
        totalRevenueMinor: revenueAgg._sum.amountMinor ?? 0,
      },
      trends: Array.from(dayBuckets.values()),
    };
  }
}

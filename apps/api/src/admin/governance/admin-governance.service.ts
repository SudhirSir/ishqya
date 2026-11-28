import { Injectable } from '@nestjs/common';
import { CampaignStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminGovernanceService {
  constructor(private readonly prisma: PrismaService) {}

  async listCampaigns() {
    const items = await this.prisma.notificationCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { items };
  }

  async createCampaign(
    adminId: string,
    payload: {
      title: string;
      body: string;
      segment?: string;
      scheduledFor?: string;
      sendNow?: boolean;
    }
  ) {
    const targetCount = await this.prisma.user.count({
      where: { status: 'ACTIVE' },
    });

    const campaign = await this.prisma.notificationCampaign.create({
      data: {
        createdById: adminId,
        title: payload.title.trim(),
        body: payload.body.trim(),
        segment: payload.segment ?? 'all_users',
        status: payload.sendNow
          ? CampaignStatus.SENT
          : payload.scheduledFor
            ? CampaignStatus.SCHEDULED
            : CampaignStatus.DRAFT,
        scheduledFor: payload.scheduledFor ? new Date(payload.scheduledFor) : null,
        sentAt: payload.sendNow ? new Date() : null,
        targetCount,
        deliveredCount: payload.sendNow ? targetCount : 0,
      },
    });

    await this.prisma.adminActivity.create({
      data: {
        adminId,
        action: 'NOTIFICATION_CAMPAIGN_CREATED',
        targetEntity: 'notification_campaigns',
        targetId: campaign.id,
      },
    });

    return campaign;
  }

  async getAnalytics() {
    const now = Date.now();
    const [dau, wau, mau, totalUsers, completedProfiles, activeMatches, totalCalls, endedCalls, activeSubs] =
      await Promise.all([
        this.prisma.user.count({ where: { lastActiveAt: { gte: new Date(now - 86_400_000) } } }),
        this.prisma.user.count({ where: { lastActiveAt: { gte: new Date(now - 7 * 86_400_000) } } }),
        this.prisma.user.count({ where: { lastActiveAt: { gte: new Date(now - 30 * 86_400_000) } } }),
        this.prisma.user.count(),
        this.prisma.profile.count({ where: { onboardingComplete: true } }),
        this.prisma.match.count({ where: { isActive: true } }),
        this.prisma.call.count(),
        this.prisma.call.count({ where: { status: 'ENDED' } }),
        this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      ]);

    return {
      dau,
      wau,
      mau,
      profileCompletionRate: totalUsers > 0 ? Math.round((completedProfiles / totalUsers) * 100) : 0,
      matchCount: activeMatches,
      videoCallSuccessRate: totalCalls > 0 ? Math.round((endedCalls / totalCalls) * 100) : 0,
      subscriptionConversionRate: totalUsers > 0 ? Math.round((activeSubs / totalUsers) * 100) : 0,
    };
  }

  async listAuditLogs() {
    const [auditLogs, activities] = await Promise.all([
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
      this.prisma.adminActivity.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: { admin: { select: { email: true, fullName: true } } },
      }),
    ]);
    return { auditLogs, activities };
  }

  async listSettings() {
    const items = await this.prisma.platformSetting.findMany({
      orderBy: { key: 'asc' },
    });
    return { items };
  }

  async upsertSetting(
    adminId: string,
    key: string,
    value: Prisma.InputJsonValue,
    description?: string
  ) {
    const prev = await this.prisma.platformSetting.findUnique({ where: { key } });
    const updated = await this.prisma.platformSetting.upsert({
      where: { key },
      create: { key, value, description, updatedById: adminId },
      update: { value, description, updatedById: adminId },
    });

    await this.prisma.adminActivity.create({
      data: {
        adminId,
        action: 'PLATFORM_SETTING_UPDATED',
        targetEntity: 'platform_settings',
        targetId: key,
        beforeValue: prev?.value ?? undefined,
        afterValue: value,
      },
    });

    return updated;
  }
}

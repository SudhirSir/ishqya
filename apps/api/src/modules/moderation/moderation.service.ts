import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AccountStatus,
  CaseSeverity,
  ReportStatus,
  RoomStatus,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SubmitContactDto } from './dto/submit-contact.dto';

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      activeUsers,
      openReports,
      pendingVerifications,
      liveRooms,
      totalMatches,
    ] = await Promise.all([
      this.prisma.user.count({ where: { status: AccountStatus.ACTIVE } }),
      this.prisma.report.count({ where: { status: ReportStatus.OPEN } }),
      this.prisma.verificationRecord.count({ where: { status: 'PENDING' } }),
      this.prisma.room.count({ where: { status: RoomStatus.LIVE } }),
      this.prisma.match.count({ where: { isActive: true } }),
    ]);

    return {
      activeUsers,
      openReports,
      pendingVerifications,
      liveRooms,
      totalMatches,
    };
  }

  async listReports(status?: ReportStatus) {
    const items = await this.prisma.report.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reporter: {
          select: { id: true, profile: { select: { displayName: true, username: true } } },
        },
        reportedUser: {
          select: { id: true, status: true, profile: { select: { displayName: true, username: true } } },
        },
      },
    });
    return { items };
  }

  async resolveReport(
    reportId: string,
    actorUserId: string,
    status: ReportStatus
  ) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Report not found.');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.report.update({
        where: { id: reportId },
        data: { status },
      });
      await tx.auditLog.create({
        data: {
          userId: actorUserId,
          action: `REPORT_${status}`,
          resource: 'reports',
          resourceId: reportId,
        },
      });
      return updated;
    });
  }

  async listUsers() {
    const items = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        role: true,
        status: true,
        isAgeConfirmed: true,
        createdAt: true,
        profile: {
          select: {
            displayName: true,
            username: true,
            verificationStatus: true,
            city: true,
          },
        },
      },
    });
    return { items };
  }

  async suspendUser(
    targetUserId: string,
    actorUserId: string,
    reason: string
  ) {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: targetUserId },
        data: { status: AccountStatus.SUSPENDED, refreshTokenHash: null },
      }),
      this.prisma.moderationAction.create({
        data: {
          targetUserId,
          actorUserId,
          actionType: 'SUSPEND',
          reason: reason.trim(),
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: actorUserId,
          action: 'USER_SUSPENDED',
          resource: 'users',
          resourceId: targetUserId,
          metadata: { reason },
        },
      }),
    ]);

    return { suspended: true, targetUserId };
  }

  async reinstateUser(targetUserId: string, actorUserId: string) {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: targetUserId },
        data: { status: AccountStatus.ACTIVE },
      }),
      this.prisma.moderationAction.create({
        data: {
          targetUserId,
          actorUserId,
          actionType: 'REINSTATE',
          reason: 'Reinstated after review',
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: actorUserId,
          action: 'USER_REINSTATED',
          resource: 'users',
          resourceId: targetUserId,
        },
      }),
    ]);

    return { reinstated: true, targetUserId };
  }

  async listAuditLogs() {
    const items = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { items };
  }

  async submitAppeal(userId: string, reason: string) {
    const log = await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'APPEAL_SUBMITTED',
        resource: 'users',
        resourceId: userId,
        metadata: { reason: reason.trim() },
      },
    });
    return { submitted: true, appealId: log.id };
  }

  async submitContact(dto: SubmitContactDto) {
    const name = dto.name.trim();
    const email = dto.email.trim().toLowerCase();
    const subject = `[${dto.topic}] ${name} (${email})`.slice(0, 160);
    const description = `From: ${name} <${email}>\nTopic: ${dto.topic}\n\n${dto.message.trim()}`.slice(
      0,
      2000
    );

    const ticket = await this.prisma.supportTicket.create({
      data: {
        subject,
        description,
        status: TicketStatus.OPEN,
        priority:
          dto.topic === 'Safety' ? CaseSeverity.HIGH : CaseSeverity.MEDIUM,
      },
    });

    return { submitted: true, ticketId: ticket.id };
  }
}

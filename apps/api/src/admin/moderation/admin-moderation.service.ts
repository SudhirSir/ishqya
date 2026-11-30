import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CaseSeverity,
  ReportStatus,
  TicketStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async listReports(status?: ReportStatus) {
    const items = await this.prisma.report.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reportedUser: {
          select: {
            id: true,
            status: true,
            profile: { select: { displayName: true, username: true } },
          },
        },
      },
    });
    return { items };
  }

  async transitionReport(
    reportId: string,
    adminId: string,
    status: ReportStatus,
    notes?: string
  ) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Report not found.');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.report.update({
        where: { id: reportId },
        data: { status },
      });

      await tx.moderationCase.upsert({
        where: { reportId },
        create: {
          reportId,
          targetUserId: report.reportedUserId,
          assignedAdminId: adminId,
          severity: CaseSeverity.MEDIUM,
          status,
          internalNotes: notes,
        },
        update: {
          assignedAdminId: adminId,
          status,
          ...(notes ? { internalNotes: notes } : {}),
        },
      });

      await tx.adminActivity.create({
        data: {
          adminId,
          action: `REPORT_${status}`,
          targetEntity: 'reports',
          targetId: reportId,
          reason: notes,
          beforeValue: { status: report.status },
          afterValue: { status },
        },
      });

      return updated;
    });
  }

  async listAppeals() {
    const items = await this.prisma.moderationAppeal.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { items };
  }

  async reviewAppeal(
    appealId: string,
    adminId: string,
    status: TicketStatus,
    reviewNotes: string
  ) {
    const updated = await this.prisma.moderationAppeal.update({
      where: { id: appealId },
      data: { status, reviewNotes },
    });
    await this.prisma.adminActivity.create({
      data: {
        adminId,
        action: `APPEAL_${status}`,
        targetEntity: 'moderation_appeals',
        targetId: appealId,
        reason: reviewNotes,
      },
    });
    return updated;
  }

  async listPendingVerifications() {
    const items = await this.prisma.verificationRecord.findMany({
      where: { status: VerificationStatus.PENDING },
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            profile: { select: { displayName: true, username: true } },
          },
        },
      },
    });
    return { items };
  }

  async reviewVerification(
    recordId: string,
    adminId: string,
    decision: 'VERIFIED' | 'REJECTED',
    reason?: string
  ) {
    if (decision === 'REJECTED' && (!reason || reason.trim().length < 3)) {
      throw new BadRequestException('Rejection reason is required.');
    }
    const record = await this.prisma.verificationRecord.findUnique({
      where: { id: recordId },
    });
    if (!record) throw new NotFoundException('Verification record not found.');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.verificationRecord.update({
        where: { id: recordId },
        data: {
          status: decision,
          notes: reason ?? record.notes,
          reviewedAt: new Date(),
        },
      });
      await tx.profile.updateMany({
        where: { userId: record.userId },
        data: { verificationStatus: decision },
      });
      await tx.adminActivity.create({
        data: {
          adminId,
          action: `VERIFICATION_${decision}`,
          targetEntity: 'verification_records',
          targetId: recordId,
          reason,
        },
      });
      return updated;
    });
  }

  async listTickets() {
    const items = await this.prisma.supportTicket.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { items };
  }

  async updateTicketStatus(
    ticketId: string,
    adminId: string,
    status: TicketStatus
  ) {
    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status, assignedAdminId: adminId },
    });
    await this.prisma.adminActivity.create({
      data: {
        adminId,
        action: `TICKET_${status}`,
        targetEntity: 'support_tickets',
        targetId: ticketId,
      },
    });
    return updated;
  }
}

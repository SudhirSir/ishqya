import { Injectable, NotFoundException } from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { SubmitVerificationDto } from './dto/submit-verification.dto';

@Injectable()
export class VerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(userId: string, dto: SubmitVerificationDto) {
    return this.prisma.$transaction(async (tx) => {
      const record = await tx.verificationRecord.create({
        data: {
          userId,
          method: dto.method,
          status: VerificationStatus.PENDING,
          notes: dto.notes?.trim(),
        },
      });

      await tx.profile.updateMany({
        where: { userId },
        data: { verificationStatus: VerificationStatus.PENDING },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'VERIFICATION_SUBMITTED',
          resource: 'verification_records',
          resourceId: record.id,
        },
      });

      return record;
    });
  }

  async getMine(userId: string) {
    const records = await this.prisma.verificationRecord.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return { items: records };
  }

  async listPending() {
    const records = await this.prisma.verificationRecord.findMany({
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
    return { items: records };
  }

  async review(
    recordId: string,
    reviewerId: string,
    dto: ReviewVerificationDto
  ) {
    const record = await this.prisma.verificationRecord.findUnique({
      where: { id: recordId },
    });
    if (!record) {
      throw new NotFoundException('Verification record not found.');
    }

    const nextStatus =
      dto.decision === 'VERIFIED'
        ? VerificationStatus.VERIFIED
        : VerificationStatus.REJECTED;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.verificationRecord.update({
        where: { id: recordId },
        data: {
          status: nextStatus,
          notes: dto.notes?.trim() ?? record.notes,
          reviewedAt: new Date(),
        },
      });

      await tx.profile.updateMany({
        where: { userId: record.userId },
        data: { verificationStatus: nextStatus },
      });

      await tx.auditLog.create({
        data: {
          userId: reviewerId,
          action: `VERIFICATION_${dto.decision}`,
          resource: 'verification_records',
          resourceId: recordId,
          metadata: { targetUserId: record.userId },
        },
      });

      return updated;
    });
  }
}

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { ReportUserDto } from './dto/report-user.dto';

@Injectable()
export class ConnectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly matchingService: MatchingService
  ) {}

  async unmatch(matchId: string, userId: string) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match || !match.isActive) {
      throw new NotFoundException('Active match not found.');
    }

    if (match.userAId !== userId && match.userBId !== userId) {
      throw new ForbiddenException('You are not a participant in this match.');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.match.update({
        where: { id: matchId },
        data: { isActive: false, unmatchedAt: now },
      }),
      this.prisma.auditLog.create({
        data: {
          userId,
          action: 'MATCH_UNMATCHED',
          resource: 'matches',
          resourceId: matchId,
        },
      }),
    ]);

    return { unmatched: true, matchId };
  }

  async blockUser(blockerId: string, blockedId: string, reason?: string) {
    if (blockerId === blockedId) {
      throw new BadRequestException('You cannot block yourself.');
    }

    const [userAId, userBId] = this.matchingService.canonicalPair(
      blockerId,
      blockedId
    );
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.block.upsert({
        where: { blockerId_blockedId: { blockerId, blockedId } },
        create: { blockerId, blockedId, reason },
        update: { reason },
      }),
      this.prisma.match.updateMany({
        where: { userAId, userBId, isActive: true },
        data: { isActive: false, unmatchedAt: now },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: blockerId,
          action: 'USER_BLOCKED',
          resource: 'blocks',
          resourceId: blockedId,
        },
      }),
    ]);

    return { blocked: true, targetUserId: blockedId };
  }

  async unblockUser(blockerId: string, blockedId: string) {
    await this.prisma.block.deleteMany({
      where: { blockerId, blockedId },
    });
    return { unblocked: true, targetUserId: blockedId };
  }

  async reportUser(
    reporterId: string,
    reportedUserId: string,
    dto: ReportUserDto
  ) {
    if (reporterId === reportedUserId) {
      throw new BadRequestException('You cannot report yourself.');
    }

    const report = await this.prisma.report.create({
      data: {
        reporterId,
        reportedUserId,
        category: dto.category.trim(),
        details: dto.details?.trim(),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: reporterId,
        action: 'USER_REPORTED',
        resource: 'reports',
        resourceId: report.id,
        metadata: { category: dto.category },
      },
    });

    return { reported: true, reportId: report.id };
  }
}

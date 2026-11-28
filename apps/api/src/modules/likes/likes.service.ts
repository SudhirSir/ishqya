import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';

@Injectable()
export class LikesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly matchingService: MatchingService
  ) {}

  async likeUser(
    fromUserId: string,
    toUserId: string,
    isSuperLike = false
  ) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('You cannot like your own profile.');
    }

    const [target, block] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: toUserId },
        select: { id: true, status: true, isAgeConfirmed: true },
      }),
      this.prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: fromUserId, blockedId: toUserId },
            { blockerId: toUserId, blockedId: fromUserId },
          ],
        },
      }),
    ]);

    if (!target || target.status !== AccountStatus.ACTIVE || !target.isAgeConfirmed) {
      throw new NotFoundException('Target user is not available.');
    }

    if (block) {
      throw new ForbiddenException('Interaction is not permitted.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.like.upsert({
        where: { fromUserId_toUserId: { fromUserId, toUserId } },
        create: { fromUserId, toUserId, isSuperLike },
        update: { isSuperLike },
      });

      const reciprocal = await tx.like.findUnique({
        where: {
          fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId },
        },
      });

      if (!reciprocal) {
        return { liked: true, isSuperLike, matched: false, match: null };
      }

      const match = await this.matchingService.createMutualMatch(
        tx,
        fromUserId,
        toUserId,
        'match'
      );

      return { liked: true, isSuperLike, matched: true, match };
    });
  }

  async passUser(fromUserId: string, toUserId: string) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('You cannot pass on your own profile.');
    }

    await this.prisma.pass.upsert({
      where: { fromUserId_toUserId: { fromUserId, toUserId } },
      create: { fromUserId, toUserId },
      update: {},
    });

    return { passed: true, targetUserId: toUserId };
  }
}

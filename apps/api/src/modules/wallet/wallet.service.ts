import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyWallet(userId: string) {
    const wallet = await this.prisma.wallet.upsert({
      where: { userId },
      create: { userId, balanceMinor: 0, currency: 'INR' },
      update: {},
      include: {
        transactions: { orderBy: { createdAt: 'desc' }, take: 50 },
      },
    });
    return wallet;
  }

  async spend(
    userId: string,
    amountMinor: number,
    idempotencyKey: string,
    kind: string
  ) {
    if (amountMinor <= 0) {
      throw new BadRequestException('Amount must be positive.');
    }

    const existingTx = await this.prisma.walletTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existingTx) {
      return existingTx;
    }

    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({
        where: { userId },
        create: { userId, balanceMinor: 0, currency: 'INR' },
        update: {},
      });

      if (wallet.balanceMinor < amountMinor) {
        throw new BadRequestException('Insufficient verified wallet balance.');
      }

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceMinor: { decrement: amountMinor } },
      });

      return tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          idempotencyKey,
          amountMinor: -amountMinor,
          kind,
        },
      });
    });
  }
}

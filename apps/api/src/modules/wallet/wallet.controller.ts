import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { WalletService } from './wallet.service';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  getMyWallet(@CurrentUser() user: AuthUserPayload) {
    return this.walletService.getMyWallet(user.userId);
  }

  @Post('spend')
  @HttpCode(HttpStatus.OK)
  spend(
    @CurrentUser() user: AuthUserPayload,
    @Body('amountMinor') amountMinor: number,
    @Body('idempotencyKey') idempotencyKey: string,
    @Body('kind') kind = 'boost'
  ) {
    return this.walletService.spend(
      user.userId,
      Number(amountMinor),
      idempotencyKey,
      kind
    );
  }
}

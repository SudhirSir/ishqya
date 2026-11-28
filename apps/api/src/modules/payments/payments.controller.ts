import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PaymentsService } from './payments.service';

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  checkout(
    @CurrentUser() user: AuthUserPayload,
    @Body('planCode') planCode: string,
    @Body('idempotencyKey') idempotencyKey: string,
    @Body('provider') provider?: string
  ) {
    return this.paymentsService.createCheckout(
      user.userId,
      planCode,
      idempotencyKey,
      provider
    );
  }

  @Post('verify')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  verify(
    @Body('idempotencyKey') idempotencyKey: string,
    @Body('providerPaymentId') providerPaymentId: string
  ) {
    return this.paymentsService.verifyAndFulfillPayment(
      idempotencyKey,
      providerPaymentId
    );
  }

  @Post(':paymentId/refund')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  refund(
    @CurrentUser() actor: AuthUserPayload,
    @Param('paymentId', ParseUUIDPipe) paymentId: string
  ) {
    return this.paymentsService.refundPayment(paymentId, actor.userId);
  }

  @Get('history')
  getHistory(@CurrentUser() user: AuthUserPayload) {
    return this.paymentsService.getHistory(user.userId);
  }
}

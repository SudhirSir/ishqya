import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PaymentStatus, SubscriptionStatus } from '@prisma/client';
import {
  AdminPrincipal,
  CurrentAdmin,
  RequirePermissions,
} from '../common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { ADMIN_PERMISSIONS } from '../rbac/permissions';
import { AdminFinanceService } from './admin-finance.service';

@Controller('admin/finance')
@UseGuards(AdminAuthGuard, AdminPermissionsGuard)
export class AdminFinanceController {
  constructor(private readonly financeService: AdminFinanceService) {}

  @Get('summary')
  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_VIEW)
  getSummary() {
    return this.financeService.getSummary();
  }

  @Get('payments')
  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_VIEW)
  listPayments(@Query('status') status?: PaymentStatus) {
    return this.financeService.listPayments(status);
  }

  @Get('subscriptions')
  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_VIEW)
  listSubscriptions(@Query('status') status?: SubscriptionStatus) {
    return this.financeService.listSubscriptions(status);
  }

  @Post('payments/:paymentId/refund')
  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_REFUND)
  @HttpCode(HttpStatus.OK)
  refund(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Body('reason') reason = 'Customer request'
  ) {
    return this.financeService.refundPayment(paymentId, admin.adminId, reason);
  }

  @Get('export')
  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_EXPORT)
  @Header('Content-Type', 'text/csv')
  exportCsv() {
    return this.financeService.exportPaymentsCsv();
  }
}

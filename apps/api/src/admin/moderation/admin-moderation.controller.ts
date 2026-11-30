import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ReportStatus, TicketStatus } from '@prisma/client';
import {
  AdminPrincipal,
  CurrentAdmin,
  RequirePermissions,
} from '../common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { ADMIN_PERMISSIONS } from '../rbac/permissions';
import { AdminModerationService } from './admin-moderation.service';

@Controller('admin/moderation')
@UseGuards(AdminAuthGuard, AdminPermissionsGuard)
export class AdminModerationController {
  constructor(private readonly modService: AdminModerationService) {}

  @Get('reports')
  @RequirePermissions(ADMIN_PERMISSIONS.MODERATION_VIEW)
  listReports(@Query('status') status?: ReportStatus) {
    return this.modService.listReports(status);
  }

  @Post('reports/:reportId/transition')
  @RequirePermissions(ADMIN_PERMISSIONS.MODERATION_ACTION)
  @HttpCode(HttpStatus.OK)
  transitionReport(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('reportId', ParseUUIDPipe) reportId: string,
    @Body('status') status: ReportStatus,
    @Body('notes') notes?: string
  ) {
    return this.modService.transitionReport(
      reportId,
      admin.adminId,
      status,
      notes
    );
  }

  @Get('appeals')
  @RequirePermissions(ADMIN_PERMISSIONS.MODERATION_VIEW)
  listAppeals() {
    return this.modService.listAppeals();
  }

  @Post('appeals/:appealId/review')
  @RequirePermissions(ADMIN_PERMISSIONS.MODERATION_ACTION)
  @HttpCode(HttpStatus.OK)
  reviewAppeal(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('appealId', ParseUUIDPipe) appealId: string,
    @Body('status') status: TicketStatus,
    @Body('reviewNotes') reviewNotes: string
  ) {
    return this.modService.reviewAppeal(
      appealId,
      admin.adminId,
      status,
      reviewNotes
    );
  }

  @Get('verifications/pending')
  @RequirePermissions(ADMIN_PERMISSIONS.VERIFICATION_VIEW)
  listPendingVerifications() {
    return this.modService.listPendingVerifications();
  }

  @Post('verifications/:recordId/review')
  @RequirePermissions(ADMIN_PERMISSIONS.VERIFICATION_REVIEW)
  @HttpCode(HttpStatus.OK)
  reviewVerification(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body('decision') decision: 'VERIFIED' | 'REJECTED',
    @Body('reason') reason?: string
  ) {
    return this.modService.reviewVerification(
      recordId,
      admin.adminId,
      decision,
      reason
    );
  }

  @Get('tickets')
  @RequirePermissions(ADMIN_PERMISSIONS.MODERATION_VIEW)
  listTickets() {
    return this.modService.listTickets();
  }

  @Post('tickets/:ticketId/status')
  @RequirePermissions(ADMIN_PERMISSIONS.MODERATION_ACTION)
  @HttpCode(HttpStatus.OK)
  updateTicketStatus(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @Body('status') status: TicketStatus
  ) {
    return this.modService.updateTicketStatus(ticketId, admin.adminId, status);
  }
}

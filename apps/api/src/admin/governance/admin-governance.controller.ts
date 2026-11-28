import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AdminPrincipal,
  CurrentAdmin,
  RequirePermissions,
} from '../common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { ADMIN_PERMISSIONS } from '../rbac/permissions';
import { AdminGovernanceService } from './admin-governance.service';

@Controller('admin/governance')
@UseGuards(AdminAuthGuard, AdminPermissionsGuard)
export class AdminGovernanceController {
  constructor(private readonly govService: AdminGovernanceService) {}

  @Get('notifications')
  @RequirePermissions(ADMIN_PERMISSIONS.NOTIFICATIONS_VIEW)
  listCampaigns() {
    return this.govService.listCampaigns();
  }

  @Post('notifications')
  @RequirePermissions(ADMIN_PERMISSIONS.NOTIFICATIONS_SEND)
  createCampaign(
    @CurrentAdmin() admin: AdminPrincipal,
    @Body()
    body: {
      title: string;
      body: string;
      segment?: string;
      scheduledFor?: string;
      sendNow?: boolean;
    }
  ) {
    return this.govService.createCampaign(admin.adminId, body);
  }

  @Get('analytics')
  @RequirePermissions(ADMIN_PERMISSIONS.ANALYTICS_VIEW)
  getAnalytics() {
    return this.govService.getAnalytics();
  }

  @Get('audit-logs')
  @RequirePermissions(ADMIN_PERMISSIONS.AUDIT_VIEW)
  listAuditLogs() {
    return this.govService.listAuditLogs();
  }

  @Get('settings')
  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  listSettings() {
    return this.govService.listSettings();
  }

  @Put('settings')
  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  upsertSetting(
    @CurrentAdmin() admin: AdminPrincipal,
    @Body()
    body: {
      key: string;
      value: Prisma.InputJsonValue;
      description?: string;
    }
  ) {
    return this.govService.upsertSetting(
      admin.adminId,
      body.key,
      body.value,
      body.description
    );
  }
}

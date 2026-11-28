import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { RequirePermissions } from '../common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { ADMIN_PERMISSIONS } from '../rbac/permissions';
import { AdminDashboardService } from './admin-dashboard.service';

@Controller('admin/dashboard')
@UseGuards(AdminAuthGuard, AdminPermissionsGuard)
export class AdminDashboardController {
  constructor(private readonly dashboardService: AdminDashboardService) {}

  @Get('overview')
  @RequirePermissions(ADMIN_PERMISSIONS.DASHBOARD_VIEW)
  getOverview(
    @Query('range') range = '7d',
    @Query('from') from?: string
  ) {
    return this.dashboardService.getOverview(range, from);
  }
}

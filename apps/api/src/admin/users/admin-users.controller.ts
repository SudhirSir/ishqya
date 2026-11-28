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
import { AccountStatus, AdminRoleCode, VerificationStatus } from '@prisma/client';
import {
  AdminPrincipal,
  CurrentAdmin,
  RequirePermissions,
} from '../common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { ADMIN_PERMISSIONS } from '../rbac/permissions';
import { AdminUsersService } from './admin-users.service';

@Controller('admin/users')
@UseGuards(AdminAuthGuard, AdminPermissionsGuard)
export class AdminUsersController {
  constructor(private readonly usersService: AdminUsersService) {}

  @Get('platform')
  @RequirePermissions(ADMIN_PERMISSIONS.USERS_VIEW)
  listPlatformUsers(
    @Query('search') search?: string,
    @Query('status') status?: AccountStatus,
    @Query('verification') verification?: VerificationStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    return this.usersService.listPlatformUsers({
      search,
      status,
      verification,
      page: Number(page) || 1,
      limit: Number(limit) || 25,
    });
  }

  @Post('platform/:userId/suspend')
  @RequirePermissions(ADMIN_PERMISSIONS.USERS_MANAGE)
  @HttpCode(HttpStatus.OK)
  suspend(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body('reason') reason: string
  ) {
    return this.usersService.moderateUserStatus(
      userId,
      admin.adminId,
      AccountStatus.SUSPENDED,
      reason
    );
  }

  @Post('platform/:userId/ban')
  @RequirePermissions(ADMIN_PERMISSIONS.USERS_BAN)
  @HttpCode(HttpStatus.OK)
  ban(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body('reason') reason: string
  ) {
    return this.usersService.moderateUserStatus(
      userId,
      admin.adminId,
      AccountStatus.BANNED,
      reason
    );
  }

  @Post('platform/:userId/restore')
  @RequirePermissions(ADMIN_PERMISSIONS.USERS_MANAGE)
  @HttpCode(HttpStatus.OK)
  restore(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body('reason') reason = 'Restored after review'
  ) {
    return this.usersService.moderateUserStatus(
      userId,
      admin.adminId,
      AccountStatus.ACTIVE,
      reason
    );
  }

  @Get('admins')
  @RequirePermissions(ADMIN_PERMISSIONS.ADMINS_MANAGE)
  listAdmins() {
    return this.usersService.listAdminAccounts();
  }

  @Post('admins')
  @RequirePermissions(ADMIN_PERMISSIONS.ADMINS_MANAGE)
  createAdmin(
    @CurrentAdmin() admin: AdminPrincipal,
    @Body()
    body: {
      email: string;
      fullName: string;
      password: string;
      roleCode: AdminRoleCode;
    }
  ) {
    return this.usersService.createAdminAccount(admin.adminId, body);
  }

  @Get('roles')
  @RequirePermissions(ADMIN_PERMISSIONS.ROLES_MANAGE)
  getRoles() {
    return this.usersService.getRoleMatrix();
  }
}

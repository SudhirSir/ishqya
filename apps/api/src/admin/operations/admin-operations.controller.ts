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
import { CallStatus, RoomStatus } from '@prisma/client';
import {
  AdminPrincipal,
  CurrentAdmin,
  RequirePermissions,
} from '../common/admin-decorators';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { ADMIN_PERMISSIONS } from '../rbac/permissions';
import { AdminOperationsService } from './admin-operations.service';

@Controller('admin/operations')
@UseGuards(AdminAuthGuard, AdminPermissionsGuard)
export class AdminOperationsController {
  constructor(private readonly opsService: AdminOperationsService) {}

  @Get('calls')
  @RequirePermissions(ADMIN_PERMISSIONS.CALLS_VIEW_META)
  listCalls(@Query('status') status?: CallStatus) {
    return this.opsService.listCalls(status);
  }

  @Post('calls/:callId/end')
  @RequirePermissions(ADMIN_PERMISSIONS.CALLS_END)
  @HttpCode(HttpStatus.OK)
  endCall(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('callId', ParseUUIDPipe) callId: string,
    @Body('reason') reason: string
  ) {
    return this.opsService.endCall(callId, admin.adminId, reason);
  }

  @Get('rooms')
  @RequirePermissions(ADMIN_PERMISSIONS.ROOMS_VIEW)
  listRooms(@Query('status') status?: RoomStatus) {
    return this.opsService.listRooms(status);
  }

  @Post('rooms/:roomId/close')
  @RequirePermissions(ADMIN_PERMISSIONS.ROOMS_MANAGE)
  @HttpCode(HttpStatus.OK)
  closeRoom(
    @CurrentAdmin() admin: AdminPrincipal,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body('reason') reason: string
  ) {
    return this.opsService.closeRoom(roomId, admin.adminId, reason);
  }

  @Get('matches')
  @RequirePermissions(ADMIN_PERMISSIONS.MATCHES_VIEW)
  listMatches() {
    return this.opsService.listMatches();
  }

  @Get('messages-meta')
  @RequirePermissions(ADMIN_PERMISSIONS.MESSAGES_META_VIEW)
  getMessagesMeta() {
    return this.opsService.getMessageSafetyMetadata();
  }
}

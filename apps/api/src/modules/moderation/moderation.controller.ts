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
import { ReportStatus, UserRole } from '@prisma/client';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ModerationService } from './moderation.service';

@Controller('moderation')
@UseGuards(JwtAuthGuard)
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Get('overview')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  getOverview() {
    return this.moderationService.getOverview();
  }

  @Get('reports')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  listReports(@Query('status') status?: ReportStatus) {
    return this.moderationService.listReports(status);
  }

  @Post('reports/:reportId/resolve')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  resolveReport(
    @CurrentUser() actor: AuthUserPayload,
    @Param('reportId', ParseUUIDPipe) reportId: string,
    @Body('status') status: ReportStatus = ReportStatus.RESOLVED
  ) {
    return this.moderationService.resolveReport(reportId, actor.userId, status);
  }

  @Get('users')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  listUsers() {
    return this.moderationService.listUsers();
  }

  @Post('users/:targetUserId/suspend')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  suspendUser(
    @CurrentUser() actor: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body('reason') reason = 'Policy violation'
  ) {
    return this.moderationService.suspendUser(targetUserId, actor.userId, reason);
  }

  @Post('users/:targetUserId/reinstate')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  reinstateUser(
    @CurrentUser() actor: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string
  ) {
    return this.moderationService.reinstateUser(targetUserId, actor.userId);
  }

  @Get('audit-logs')
  @Roles(UserRole.ADMIN)
  listAuditLogs() {
    return this.moderationService.listAuditLogs();
  }

  @Post('appeals')
  @HttpCode(HttpStatus.CREATED)
  submitAppeal(
    @CurrentUser() user: AuthUserPayload,
    @Body('reason') reason: string
  ) {
    return this.moderationService.submitAppeal(
      user.userId,
      reason || 'Requesting account review'
    );
  }
}

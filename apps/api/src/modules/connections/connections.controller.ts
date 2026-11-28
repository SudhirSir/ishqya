import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ConnectionsService } from './connections.service';
import { BlockUserDto } from './dto/block-user.dto';
import { ReportUserDto } from './dto/report-user.dto';

@Controller('connections')
@UseGuards(JwtAuthGuard)
export class ConnectionsController {
  constructor(private readonly connectionsService: ConnectionsService) {}

  @Post('matches/:matchId/unmatch')
  @HttpCode(HttpStatus.OK)
  unmatch(
    @CurrentUser() user: AuthUserPayload,
    @Param('matchId', ParseUUIDPipe) matchId: string
  ) {
    return this.connectionsService.unmatch(matchId, user.userId);
  }

  @Post('users/:targetUserId/block')
  @HttpCode(HttpStatus.OK)
  block(
    @CurrentUser() user: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: BlockUserDto
  ) {
    return this.connectionsService.blockUser(
      user.userId,
      targetUserId,
      dto.reason
    );
  }

  @Delete('users/:targetUserId/block')
  unblock(
    @CurrentUser() user: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string
  ) {
    return this.connectionsService.unblockUser(user.userId, targetUserId);
  }

  @Post('users/:targetUserId/report')
  @HttpCode(HttpStatus.CREATED)
  report(
    @CurrentUser() user: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: ReportUserDto
  ) {
    return this.connectionsService.reportUser(user.userId, targetUserId, dto);
  }
}

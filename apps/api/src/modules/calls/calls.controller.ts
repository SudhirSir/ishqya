import {
  Body,
  Controller,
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
import { CallsService } from './calls.service';
import { ConnectAfterCallDto } from './dto/connect-after-call.dto';
import { JoinQueueDto } from './dto/join-queue.dto';
import { RespondInviteDto } from './dto/respond-invite.dto';

@Controller('video-chat')
@UseGuards(JwtAuthGuard)
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Post('queue/join')
  @HttpCode(HttpStatus.OK)
  joinQueue(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: JoinQueueDto
  ) {
    return this.callsService.joinQueue(user.userId, dto);
  }

  @Post('queue/leave')
  @HttpCode(HttpStatus.OK)
  leaveQueue(
    @CurrentUser() user: AuthUserPayload,
    @Body() body: { language?: string; languages?: string[] }
  ) {
    return this.callsService.leaveQueue(
      user.userId,
      body.languages?.length ? body.languages : body.language ?? 'English'
    );
  }

  @Post(':callId/respond')
  @HttpCode(HttpStatus.OK)
  respondInvite(
    @CurrentUser() user: AuthUserPayload,
    @Param('callId', ParseUUIDPipe) callId: string,
    @Body() dto: RespondInviteDto
  ) {
    return this.callsService.respondInvite(callId, user.userId, dto.action);
  }

  @Post(':callId/end')
  @HttpCode(HttpStatus.OK)
  endCall(
    @CurrentUser() user: AuthUserPayload,
    @Param('callId', ParseUUIDPipe) callId: string
  ) {
    return this.callsService.endCall(callId, user.userId);
  }

  @Post(':callId/connect')
  @HttpCode(HttpStatus.OK)
  connectAfterCall(
    @CurrentUser() user: AuthUserPayload,
    @Param('callId', ParseUUIDPipe) callId: string,
    @Body() dto: ConnectAfterCallDto
  ) {
    return this.callsService.connectAfterCall(
      callId,
      user.userId,
      dto.wantsMatch
    );
  }
}

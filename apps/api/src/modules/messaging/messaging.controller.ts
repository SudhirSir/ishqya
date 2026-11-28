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
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RespondRequestDto } from './dto/respond-request.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { SendRequestDto } from './dto/send-request.dto';
import { MessagingService } from './messaging.service';

@Controller('messaging')
@UseGuards(JwtAuthGuard)
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  @Get('matches/:matchId/messages')
  getMessages(
    @CurrentUser() user: AuthUserPayload,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Query('limit') limit?: string
  ) {
    return this.messagingService.getMessages(
      matchId,
      user.userId,
      Number(limit) || 50
    );
  }

  @Post('matches/:matchId/messages')
  sendMessage(
    @CurrentUser() user: AuthUserPayload,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: SendMessageDto
  ) {
    return this.messagingService.sendMessage(matchId, user.userId, dto);
  }

  @Post('matches/:matchId/read')
  @HttpCode(HttpStatus.OK)
  markAsRead(
    @CurrentUser() user: AuthUserPayload,
    @Param('matchId', ParseUUIDPipe) matchId: string
  ) {
    return this.messagingService.markAsRead(matchId, user.userId);
  }

  @Get('requests')
  getIncomingRequests(@CurrentUser() user: AuthUserPayload) {
    return this.messagingService.getIncomingRequests(user.userId);
  }

  @Post('requests/:targetUserId')
  sendRequest(
    @CurrentUser() user: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: SendRequestDto
  ) {
    return this.messagingService.sendMessageRequest(
      user.userId,
      targetUserId,
      dto.introText
    );
  }

  @Post('requests/:requestId/respond')
  @HttpCode(HttpStatus.OK)
  respondRequest(
    @CurrentUser() user: AuthUserPayload,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() dto: RespondRequestDto
  ) {
    return this.messagingService.respondToRequest(
      requestId,
      user.userId,
      dto.action
    );
  }
}

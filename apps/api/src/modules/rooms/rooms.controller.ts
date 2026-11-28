import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { RoomsService } from './rooms.service';

@Controller('rooms')
@UseGuards(JwtAuthGuard)
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  list(@Query('category') category?: string) {
    return this.roomsService.listRooms(category);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateRoomDto
  ) {
    return this.roomsService.createRoom(user.userId, dto);
  }

  @Get(':roomId')
  getDetails(@Param('roomId', ParseUUIDPipe) roomId: string) {
    return this.roomsService.getRoomDetails(roomId);
  }

  @Post(':roomId/join')
  @HttpCode(HttpStatus.OK)
  join(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string
  ) {
    return this.roomsService.joinRoom(roomId, user.userId);
  }

  @Post(':roomId/leave')
  @HttpCode(HttpStatus.OK)
  leave(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string
  ) {
    return this.roomsService.leaveRoom(roomId, user.userId);
  }

  @Post(':roomId/raise-hand')
  @HttpCode(HttpStatus.OK)
  raiseHand(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body('raised') raised = true
  ) {
    return this.roomsService.toggleRaiseHand(roomId, user.userId, Boolean(raised));
  }

  @Put(':roomId/members/:targetUserId/role')
  setRole(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: UpdateMemberRoleDto
  ) {
    return this.roomsService.setMemberRole(
      roomId,
      user.userId,
      targetUserId,
      dto.role
    );
  }

  @Post(':roomId/members/:targetUserId/mute')
  @HttpCode(HttpStatus.OK)
  mute(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body('isMuted') isMuted = true
  ) {
    return this.roomsService.muteMember(
      roomId,
      user.userId,
      targetUserId,
      Boolean(isMuted)
    );
  }

  @Delete(':roomId/members/:targetUserId')
  removeMember(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string
  ) {
    return this.roomsService.removeMember(roomId, user.userId, targetUserId);
  }

  @Post(':roomId/end')
  @HttpCode(HttpStatus.OK)
  endRoom(
    @CurrentUser() user: AuthUserPayload,
    @Param('roomId', ParseUUIDPipe) roomId: string
  ) {
    return this.roomsService.endRoom(roomId, user.userId);
  }
}

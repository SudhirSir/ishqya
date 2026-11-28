import { Body, Controller, Get, Param, ParseUUIDPipe, Put, UseGuards } from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UpsertProfileDto } from './dto/upsert-profile.dto';
import { ProfilesService } from './profiles.service';

@Controller('profiles')
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  getMyProfile(@CurrentUser() user: AuthUserPayload) {
    return this.profilesService.getMyProfile(user.userId);
  }

  @Put('me')
  upsertMyProfile(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpsertProfileDto
  ) {
    return this.profilesService.upsertMyProfile(user.userId, dto);
  }

  @Get(':userId')
  getPublicProfile(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.profilesService.getPublicProfile(userId);
  }
}

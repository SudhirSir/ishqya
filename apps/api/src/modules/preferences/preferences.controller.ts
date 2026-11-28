import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { PreferencesService } from './preferences.service';

@Controller('preferences')
@UseGuards(JwtAuthGuard)
export class PreferencesController {
  constructor(private readonly preferencesService: PreferencesService) {}

  @Get('me')
  getMyPreferences(@CurrentUser() user: AuthUserPayload) {
    return this.preferencesService.getMyPreferences(user.userId);
  }

  @Put('me')
  upsertMyPreferences(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpdatePreferencesDto
  ) {
    return this.preferencesService.upsertMyPreferences(user.userId, dto);
  }
}

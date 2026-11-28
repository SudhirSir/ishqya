import { Controller, Delete, Get, UseGuards } from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: AuthUserPayload) {
    return this.usersService.getMe(user.userId);
  }

  @Delete('me')
  requestDeletion(@CurrentUser() user: AuthUserPayload) {
    return this.usersService.requestAccountDeletion(user.userId);
  }
}

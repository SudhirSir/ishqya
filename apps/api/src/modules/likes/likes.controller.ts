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
import { LikeUserDto } from './dto/like-user.dto';
import { LikesService } from './likes.service';

@Controller('likes')
@UseGuards(JwtAuthGuard)
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post(':targetUserId')
  @HttpCode(HttpStatus.OK)
  like(
    @CurrentUser() user: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: LikeUserDto
  ) {
    return this.likesService.likeUser(
      user.userId,
      targetUserId,
      dto.isSuperLike ?? false
    );
  }

  @Post(':targetUserId/pass')
  @HttpCode(HttpStatus.OK)
  pass(
    @CurrentUser() user: AuthUserPayload,
    @Param('targetUserId', ParseUUIDPipe) targetUserId: string
  ) {
    return this.likesService.passUser(user.userId, targetUserId);
  }
}

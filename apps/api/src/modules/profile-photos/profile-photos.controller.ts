import {
  Body,
  Controller,
  Delete,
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
import { ConfirmPhotoDto } from './dto/confirm-photo.dto';
import { PresignPhotoDto } from './dto/presign-photo.dto';
import { ProfilePhotosService } from './profile-photos.service';

@Controller('profile-photos')
@UseGuards(JwtAuthGuard)
export class ProfilePhotosController {
  constructor(private readonly photosService: ProfilePhotosService) {}

  @Post('presign')
  presign(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: PresignPhotoDto
  ) {
    return this.photosService.createPresignedUpload(user.userId, dto);
  }

  @Post('confirm')
  confirm(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: ConfirmPhotoDto
  ) {
    return this.photosService.confirmPhoto(user.userId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.photosService.deletePhoto(user.userId, id);
  }
}

import { Module } from '@nestjs/common';
import { ProfilePhotosController } from './profile-photos.controller';
import { ProfilePhotosService } from './profile-photos.service';

@Module({
  controllers: [ProfilePhotosController],
  providers: [ProfilePhotosService],
  exports: [ProfilePhotosService],
})
export class ProfilePhotosModule {}

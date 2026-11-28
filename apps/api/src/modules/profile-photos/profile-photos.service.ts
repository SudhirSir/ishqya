import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../../storage/storage.service';
import { ConfirmPhotoDto } from './dto/confirm-photo.dto';
import { PresignPhotoDto } from './dto/presign-photo.dto';

const EXT_BY_MIME: Record<PresignPhotoDto['contentType'], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class ProfilePhotosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService
  ) {}

  async createPresignedUpload(userId: string, dto: PresignPhotoDto) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { photos: true },
    });

    if (!profile) {
      throw new NotFoundException('Create your profile before uploading photos.');
    }

    if (profile.photos.length >= 6) {
      throw new BadRequestException('Maximum of 6 profile photos allowed.');
    }

    const ext = EXT_BY_MIME[dto.contentType];
    const objectKey = `profiles/${userId}/${randomUUID()}.${ext}`;
    return this.storage.createPresignedUploadUrl(objectKey, dto.contentType);
  }

  async confirmPhoto(userId: string, dto: ConfirmPhotoDto) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new NotFoundException('Profile not found.');
    }

    if (!dto.objectKey.startsWith(`profiles/${userId}/`)) {
      throw new ForbiddenException('Invalid photo object key for user.');
    }

    return this.prisma.profilePhoto.upsert({
      where: {
        profileId_position: {
          profileId: profile.id,
          position: dto.position,
        },
      },
      create: {
        profileId: profile.id,
        objectKey: dto.objectKey,
        url: dto.url,
        position: dto.position,
        isPrimary: dto.isPrimary ?? dto.position === 0,
      },
      update: {
        objectKey: dto.objectKey,
        url: dto.url,
        isPrimary: dto.isPrimary ?? dto.position === 0,
      },
    });
  }

  async deletePhoto(userId: string, photoId: string) {
    const photo = await this.prisma.profilePhoto.findUnique({
      where: { id: photoId },
      include: { profile: { select: { userId: true } } },
    });

    if (!photo) {
      throw new NotFoundException('Photo not found.');
    }

    if (photo.profile.userId !== userId) {
      throw new ForbiddenException('You cannot delete another user’s photo.');
    }

    await this.prisma.profilePhoto.delete({ where: { id: photoId } });
    try {
      await this.storage.deleteObject(photo.objectKey);
    } catch {
      // Best-effort object storage cleanup; DB record is already removed.
    }

    return { deleted: true, id: photoId };
  }
}

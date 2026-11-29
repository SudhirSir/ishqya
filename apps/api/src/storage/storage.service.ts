import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly endpoint: string;

  constructor(private readonly config: ConfigService) {
    this.bucket = this.config.get<string>('S3_BUCKET') ?? 'ishqya-media-dev';
    this.endpoint =
      this.config.get<string>('S3_ENDPOINT') ?? 'http://localhost:9000';
    const region = this.config.get<string>('S3_REGION') ?? 'ap-south-1';

    this.s3 = new S3Client({
      region,
      endpoint: this.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: this.config.get<string>('S3_ACCESS_KEY_ID') ?? 'minioadmin',
        secretAccessKey:
          this.config.get<string>('S3_SECRET_ACCESS_KEY') ?? 'minioadmin',
      },
    });
  }

  async createPresignedUploadUrl(
    objectKey: string,
    contentType: string
  ): Promise<{ uploadUrl: string; publicUrl: string; objectKey: string }> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
    const cleanEndpoint = this.endpoint.replace(/\/+$/, '');
    const publicBase = cleanEndpoint.endsWith('/storage/v1/s3')
      ? cleanEndpoint.replace(/\/storage\/v1\/s3$/, '/storage/v1/object/public')
      : cleanEndpoint;
    const publicUrl = `${publicBase}/${this.bucket}/${objectKey}`;

    return { uploadUrl, publicUrl, objectKey };
  }

  async deleteObject(objectKey: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
    });
    await this.s3.send(command);
  }
}

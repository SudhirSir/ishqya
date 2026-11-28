import { IsIn, IsInt, Max, Min } from 'class-validator';

export class PresignPhotoDto {
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType!: 'image/jpeg' | 'image/png' | 'image/webp';

  @IsInt()
  @Min(0)
  @Max(5)
  position!: number;
}

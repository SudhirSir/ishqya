import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

export class ConfirmPhotoDto {
  @IsString()
  @IsNotEmpty()
  objectKey!: string;

  @IsUrl({ require_tld: false })
  url!: string;

  @IsInt()
  @Min(0)
  @Max(5)
  position!: number;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

import { IsBoolean, IsOptional } from 'class-validator';

export class LikeUserDto {
  @IsOptional()
  @IsBoolean()
  isSuperLike?: boolean;
}

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { GenderIdentity } from '@prisma/client';

export class UpsertProfileDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  displayName!: string;

  @IsString()
  @Matches(/^[a-z0-9_]{3,20}$/, {
    message: 'Username must be 3-20 lowercase letters, numbers, or underscores.',
  })
  username!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  bio?: string;

  @IsOptional()
  @IsEnum(GenderIdentity)
  genderIdentity?: GenderIdentity;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  languages?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  interests?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsBoolean()
  onboardingComplete?: boolean;
}

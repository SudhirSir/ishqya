import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { DatingIntent, GenderIdentity } from '@prisma/client';

export class UpdatePreferencesDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsEnum(GenderIdentity, { each: true })
  datingPreferences?: GenderIdentity[];

  @IsOptional()
  @IsEnum(DatingIntent)
  datingIntent?: DatingIntent;

  @IsOptional()
  @IsInt()
  @Min(18)
  @Max(99)
  minAge?: number;

  @IsOptional()
  @IsInt()
  @Min(18)
  @Max(99)
  maxAge?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  maxDistanceKm?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  preferredLanguages?: string[];

  @IsOptional()
  @IsBoolean()
  enableApproximateLocation?: boolean;

  @IsOptional()
  @IsBoolean()
  showAge?: boolean;

  @IsOptional()
  @IsBoolean()
  showGender?: boolean;

  @IsOptional()
  @IsBoolean()
  showApproximateDistance?: boolean;

  @IsOptional()
  @IsBoolean()
  showOnlineStatus?: boolean;

  @IsOptional()
  @IsBoolean()
  allowMessageRequests?: boolean;

  @IsOptional()
  @IsBoolean()
  readReceipts?: boolean;

  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;
}

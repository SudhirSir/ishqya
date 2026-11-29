import { IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class GoogleAuthDto {
  @IsOptional()
  @IsString()
  idToken?: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2026)
  birthYear?: number;

  @IsOptional()
  @IsBoolean()
  isAgeConfirmed?: boolean;
}

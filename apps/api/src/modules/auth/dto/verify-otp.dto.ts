import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class VerifyOtpDto {
  @IsString()
  @Matches(/^\+[1-9]\d{0,3}$/)
  countryCode!: string;

  @IsString()
  @Matches(/^\d{8,12}$/)
  phoneNumber!: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit code' })
  code!: string;

  @IsOptional()
  @IsInt()
  @Min(1920)
  @Max(2100)
  birthYear?: number;

  @IsOptional()
  @IsBoolean()
  isAgeConfirmed?: boolean;
}

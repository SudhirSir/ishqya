import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class RequestOtpDto {
  @IsString()
  @Matches(/^\+[1-9]\d{0,3}$/, { message: 'Invalid country code' })
  countryCode!: string;

  @IsString()
  @Matches(/^\d{8,12}$/, { message: 'Phone number must be 8 to 12 digits' })
  phoneNumber!: string;

  @IsOptional()
  @IsIn(['signup', 'login'])
  mode?: 'signup' | 'login';

  @IsOptional()
  @IsInt()
  @Min(1920)
  @Max(2100)
  birthYear?: number;

  @IsOptional()
  @IsBoolean()
  isAgeConfirmed?: boolean;
}

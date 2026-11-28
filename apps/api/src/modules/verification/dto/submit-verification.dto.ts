import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class SubmitVerificationDto {
  @IsIn(['selfie_liveness', 'government_id_age'])
  method!: 'selfie_liveness' | 'government_id_age';

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}

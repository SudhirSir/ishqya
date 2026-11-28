import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReportUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  category!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  details?: string;
}

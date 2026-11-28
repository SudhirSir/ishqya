import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class GenerateIcebreakersDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  partnerName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  sharedInterests?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(40)
  language?: string;
}

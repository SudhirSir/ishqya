import { IsOptional, IsString, MaxLength } from 'class-validator';

export class JoinQueueDto {
  @IsString()
  @MaxLength(40)
  language!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  vibe?: string;
}

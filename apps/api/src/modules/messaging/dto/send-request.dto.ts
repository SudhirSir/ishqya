import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SendRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(400)
  introText!: string;
}

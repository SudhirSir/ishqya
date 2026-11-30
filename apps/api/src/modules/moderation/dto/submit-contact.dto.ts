import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class SubmitContactDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @IsIn(['Support', 'Safety', 'Careers', 'Partnerships'])
  topic!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(1800)
  message!: string;
}

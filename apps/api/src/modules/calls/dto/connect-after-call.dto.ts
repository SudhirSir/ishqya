import { IsBoolean } from 'class-validator';

export class ConnectAfterCallDto {
  @IsBoolean()
  wantsMatch!: boolean;
}

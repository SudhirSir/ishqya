import { IsEnum } from 'class-validator';
import { RoomRole } from '@prisma/client';

export class UpdateMemberRoleDto {
  @IsEnum(RoomRole)
  role!: RoomRole;
}

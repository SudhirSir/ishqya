import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { AdminRoleCode } from '@prisma/client';
import { AdminPermissionKey } from '../rbac/permissions';

export interface AdminPrincipal {
  adminId: string;
  email: string;
  roleCode: AdminRoleCode;
  permissions: AdminPermissionKey[];
  sessionId: string;
  tokenType: 'admin';
}

export const ADMIN_PERMISSIONS_KEY = 'admin_permissions';
export const RequirePermissions = (...permissions: AdminPermissionKey[]) =>
  SetMetadata(ADMIN_PERMISSIONS_KEY, permissions);

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AdminPrincipal => {
    const req = ctx.switchToHttp().getRequest<{ user: AdminPrincipal }>();
    return req.user;
  }
);

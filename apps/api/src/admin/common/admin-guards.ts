import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { ADMIN_PERMISSIONS_KEY, AdminPrincipal } from './admin-decorators';
import { AdminPermissionKey } from '../rbac/permissions';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: AdminPrincipal }>();
    const cookieToken = (req as Request & { cookies?: Record<string, string> })
      .cookies?.ishqya_admin_access;
    const headerToken = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    const token = cookieToken || headerToken;

    if (!token) {
      throw new UnauthorizedException('Admin authentication required.');
    }

    try {
      const payload = await this.jwt.verifyAsync<AdminPrincipal & { sub: string }>(
        token,
        {
          secret:
            this.config.get<string>('JWT_ADMIN_ACCESS_SECRET') ??
            'dev-insecure-admin-access-secret',
        }
      );

      // Strictly reject normal mobile user tokens even if signed with another secret
      if (payload.tokenType !== 'admin' || !payload.adminId) {
        throw new ForbiddenException('Invalid admin principal.');
      }

      req.user = {
        adminId: payload.adminId,
        email: payload.email,
        roleCode: payload.roleCode,
        permissions: payload.permissions ?? [],
        sessionId: payload.sessionId,
        tokenType: 'admin',
      };
      return true;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      throw new UnauthorizedException('Invalid or expired admin session.');
    }
  }
}

@Injectable()
export class AdminPermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AdminPermissionKey[]>(
      ADMIN_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()]
    );
    if (!required || required.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{ user?: AdminPrincipal }>();
    const admin = req.user;
    if (!admin || admin.tokenType !== 'admin') {
      throw new ForbiddenException('Admin authorization required.');
    }

    const hasAll = required.every((p) => admin.permissions.includes(p));
    if (!hasAll) {
      throw new ForbiddenException(
        `Missing required permission: ${required.join(', ')}`
      );
    }

    return true;
  }
}

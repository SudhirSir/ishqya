import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AdminPrincipal, CurrentAdmin } from '../common/admin-decorators';
import { AdminAuthGuard } from '../common/admin-guards';
import { AdminAuthService } from './admin-auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';

@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: AdminLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.login(dto, req.ip);

    if (!result.mfaRequired && result.accessToken && result.refreshToken) {
      const isProd = process.env.NODE_ENV === 'production';
      res.cookie('ishqya_admin_access', result.accessToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: 15 * 60_000,
      });
      res.cookie('ishqya_admin_refresh', result.refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: (dto.rememberDevice ? 14 : 1) * 86_400_000,
      });
    }

    return result;
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  getMe(@CurrentAdmin() admin: AdminPrincipal) {
    return this.authService.getMe(admin);
  }

  @Post('mfa/setup')
  @UseGuards(AdminAuthGuard)
  setupMfa(@CurrentAdmin() admin: AdminPrincipal) {
    return this.authService.setupMfa(admin.adminId);
  }

  @Post('mfa/enable')
  @UseGuards(AdminAuthGuard)
  @HttpCode(HttpStatus.OK)
  enableMfa(
    @CurrentAdmin() admin: AdminPrincipal,
    @Body('code') code: string
  ) {
    return this.authService.enableMfa(admin.adminId, code);
  }

  @Get('sessions')
  @UseGuards(AdminAuthGuard)
  listSessions(@CurrentAdmin() admin: AdminPrincipal) {
    return this.authService.listSessions(admin.adminId);
  }

  @Get('login-history')
  @UseGuards(AdminAuthGuard)
  listLoginHistory(@CurrentAdmin() admin: AdminPrincipal) {
    return this.authService.listLoginHistory(admin.adminId);
  }

  @Post('logout')
  @UseGuards(AdminAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentAdmin() admin: AdminPrincipal,
    @Res({ passthrough: true }) res: Response
  ) {
    res.clearCookie('ishqya_admin_access');
    res.clearCookie('ishqya_admin_refresh');
    return this.authService.logoutSession(admin.adminId, admin.sessionId);
  }

  @Post('logout-all')
  @UseGuards(AdminAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logoutAll(
    @CurrentAdmin() admin: AdminPrincipal,
    @Res({ passthrough: true }) res: Response
  ) {
    res.clearCookie('ishqya_admin_access');
    res.clearCookie('ishqya_admin_refresh');
    return this.authService.logoutAll(admin.adminId);
  }
}

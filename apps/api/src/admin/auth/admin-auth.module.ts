import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminAuthGuard, AdminPermissionsGuard } from '../common/admin-guards';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminAuthGuard, AdminPermissionsGuard],
  exports: [AdminAuthService, AdminAuthGuard, AdminPermissionsGuard, JwtModule],
})
export class AdminAuthModule {}

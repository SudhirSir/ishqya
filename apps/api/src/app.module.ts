import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { RolesGuard } from './common/guards/roles.guard';
import { AdminAuthModule } from './admin/auth/admin-auth.module';
import { AdminDashboardModule } from './admin/dashboard/admin-dashboard.module';
import { AdminFinanceModule } from './admin/finance/admin-finance.module';
import { AdminGovernanceModule } from './admin/governance/admin-governance.module';
import { AdminModerationModule } from './admin/moderation/admin-moderation.module';
import { AdminOperationsModule } from './admin/operations/admin-operations.module';
import { AdminUsersModule } from './admin/users/admin-users.module';
import { HealthController } from './health.controller';
import { AiModule } from './modules/ai/ai.module';
import { AuthModule } from './modules/auth/auth.module';
import { CallsModule } from './modules/calls/calls.module';
import { ConnectionsModule } from './modules/connections/connections.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { LikesModule } from './modules/likes/likes.module';
import { LivekitModule } from './modules/livekit/livekit.module';
import { MatchingModule } from './modules/matching/matching.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PreferencesModule } from './modules/preferences/preferences.module';
import { ProfilePhotosModule } from './modules/profile-photos/profile-photos.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { RoomsModule } from './modules/rooms/rooms.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { UsersModule } from './modules/users/users.module';
import { VerificationModule } from './modules/verification/verification.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    PrismaModule,
    RedisModule,
    StorageModule,
    LivekitModule,
    AuthModule,
    UsersModule,
    ProfilesModule,
    ProfilePhotosModule,
    PreferencesModule,
    DiscoveryModule,
    MatchingModule,
    LikesModule,
    MessagingModule,
    ConnectionsModule,
    CallsModule,
    RoomsModule,
    VerificationModule,
    ModerationModule,
    AiModule,
    SubscriptionsModule,
    PaymentsModule,
    WalletModule,
    AdminAuthModule,
    AdminDashboardModule,
    AdminUsersModule,
    AdminOperationsModule,
    AdminModerationModule,
    AdminFinanceModule,
    AdminGovernanceModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}

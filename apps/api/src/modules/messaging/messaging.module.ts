import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MatchingModule } from '../matching/matching.module';
import { MessagingController } from './messaging.controller';
import { MessagingGateway } from './messaging.gateway';
import { MessagingService } from './messaging.service';

@Module({
  imports: [MatchingModule, JwtModule.register({})],
  controllers: [MessagingController],
  providers: [MessagingService, MessagingGateway],
  exports: [MessagingService, MessagingGateway],
})
export class MessagingModule {}

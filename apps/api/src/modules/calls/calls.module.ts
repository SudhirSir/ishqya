import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MatchingModule } from '../matching/matching.module';
import { CallsController } from './calls.controller';
import { CallsGateway } from './calls.gateway';
import { CallsService } from './calls.service';

@Module({
  imports: [MatchingModule, JwtModule.register({})],
  controllers: [CallsController],
  providers: [CallsService, CallsGateway],
  exports: [CallsService, CallsGateway],
})
export class CallsModule {}

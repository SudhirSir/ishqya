import { Module } from '@nestjs/common';
import { ContactController } from './contact.controller';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';

@Module({
  controllers: [ModerationController, ContactController],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}

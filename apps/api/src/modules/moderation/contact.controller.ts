import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { SubmitContactDto } from './dto/submit-contact.dto';
import { ModerationService } from './moderation.service';

@Controller('contact')
export class ContactController {
  constructor(private readonly moderationService: ModerationService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  submitContact(@Body() dto: SubmitContactDto) {
    return this.moderationService.submitContact(dto);
  }
}

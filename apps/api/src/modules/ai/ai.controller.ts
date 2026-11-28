import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AiService } from './ai.service';
import { GenerateIcebreakersDto } from './dto/generate-icebreakers.dto';
import { SuggestBioDto } from './dto/suggest-bio.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('icebreakers')
  @HttpCode(HttpStatus.OK)
  icebreakers(@Body() dto: GenerateIcebreakersDto) {
    return this.aiService.generateIcebreakers(dto);
  }

  @Post('profile-bio')
  @HttpCode(HttpStatus.OK)
  suggestBio(@Body() dto: SuggestBioDto) {
    return this.aiService.suggestBio(dto);
  }

  @Post('safety-check')
  @HttpCode(HttpStatus.OK)
  safetyCheck(@Body('text') text = '') {
    return this.aiService.checkSafety(text);
  }
}

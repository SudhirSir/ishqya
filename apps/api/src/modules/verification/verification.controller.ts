import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { VerificationService } from './verification.service';

@Controller('verification')
@UseGuards(JwtAuthGuard)
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('submit')
  submit(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: SubmitVerificationDto
  ) {
    return this.verificationService.submit(user.userId, dto);
  }

  @Get('me')
  getMine(@CurrentUser() user: AuthUserPayload) {
    return this.verificationService.getMine(user.userId);
  }

  @Get('pending')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  listPending() {
    return this.verificationService.listPending();
  }

  @Post(':recordId/review')
  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  review(
    @CurrentUser() reviewer: AuthUserPayload,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: ReviewVerificationDto
  ) {
    return this.verificationService.review(recordId, reviewer.userId, dto);
  }
}

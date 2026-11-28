import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  AuthUserPayload,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { DiscoveryFilter, DiscoveryService } from './discovery.service';

@Controller('discovery')
@UseGuards(JwtAuthGuard)
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get('feed')
  getFeed(
    @CurrentUser() user: AuthUserPayload,
    @Query('filter') filter: DiscoveryFilter = 'all',
    @Query('limit') limit?: string
  ) {
    const parsedLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
    return this.discoveryService.getFeed(user.userId, filter, parsedLimit);
  }
}

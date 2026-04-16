import { Controller, Get } from '@nestjs/common';
import { BroadcastsService } from './broadcasts.service';

@Controller('broadcasts')
export class BroadcastsController {
  constructor(private readonly broadcastsService: BroadcastsService) {}

  @Get('sent')
  async getSentBroadcasts() {
    return this.broadcastsService.getSentBroadcasts();
  }
}

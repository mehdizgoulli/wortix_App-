import { Controller, Get } from '@nestjs/common';
import type { Health } from '@wortix/contracts';
import { HealthService } from './health.service.js';

/** Outside `/api`, so Caddy does not expose it to the internet. */
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get('live')
  live(): Health {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready(): Promise<Health> {
    await this.health.assertDatabaseReachable();
    return { status: 'ok' };
  }
}

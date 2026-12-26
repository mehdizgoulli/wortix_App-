import { Controller, Get } from '@nestjs/common';
import type { Health } from '@wortix/contracts';
import { Public } from '../auth/http/public.decorator.js';
import { HealthService } from './health.service.js';

/** Outside `/api`, so Caddy does not expose it to the internet. */
@Public('The deploy and the monitoring check it without an account. It shows no data.')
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

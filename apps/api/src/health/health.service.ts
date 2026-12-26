import { Injectable, Logger } from '@nestjs/common';
import { ProblemError } from '../common/problem-error.js';
import { DatabaseService } from '../database/database.service.js';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly database: DatabaseService) {}

  async assertDatabaseReachable(): Promise<void> {
    try {
      await this.database.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.warn(error);
      throw new ProblemError(503, 'DATABASE_UNAVAILABLE', 'Database unavailable');
    }
  }
}

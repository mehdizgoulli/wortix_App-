import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { ProblemError } from '../../common/problem-error.js';
import type { Env } from '../../config/env.js';
import { ENV } from '../../core/core.module.js';

const READING_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** CSRF protection in addition to `SameSite`. Browsers send `Origin` with every writing request. */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Pick<Env, 'APP_ORIGIN'>) {}

  canActivate(context: ExecutionContext): boolean {
    const { method, headers } = context.switchToHttp().getRequest<Request>();
    if (READING_METHODS.includes(method)) return true;
    if (headers.origin === new URL(this.env.APP_ORIGIN).origin) return true;
    throw new ProblemError(403, 'WRONG_ORIGIN', 'Wrong origin');
  }
}

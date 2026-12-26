import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ProblemError } from '../../common/problem-error.js';
import { AuthService } from '../auth.service.js';
import { rememberSession } from './current-session.decorator.js';
import { PUBLIC_REASON } from './public.decorator.js';
import { readSessionCookie } from './session-cookie.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<string | undefined>(PUBLIC_REASON, targets)) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = readSessionCookie(request);
    const session = token ? await this.auth.findActiveSession(token) : undefined;
    if (!session) throw new ProblemError(401, 'UNAUTHENTICATED', 'Login required');

    rememberSession(request, session);
    return true;
  }
}

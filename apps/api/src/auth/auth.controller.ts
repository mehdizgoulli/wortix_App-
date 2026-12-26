import { Body, Controller, Get, HttpCode, Ip, Post, Res } from '@nestjs/common';
import {
  currentUserSchema,
  loginRequestSchema,
  type CurrentUser,
  type LoginRequest,
} from '@wortix/contracts';
import type { Response } from 'express';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { StoredSession } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { CurrentSession } from './http/current-session.decorator.js';
import { Public } from './http/public.decorator.js';
import { clearSessionCookie, setSessionCookie } from './http/session-cookie.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public('Nobody has a session before the login.')
  @Post('login')
  @HttpCode(204)
  async login(
    @Body(new ZodValidationPipe(loginRequestSchema)) credentials: LoginRequest,
    @Ip() address: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    setSessionCookie(response, await this.auth.login(credentials, address));
  }

  @Get('me')
  me(@CurrentSession() session: StoredSession): CurrentUser {
    return currentUserSchema.parse(session.user);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @CurrentSession() session: StoredSession,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logout(session);
    clearSessionCookie(response);
  }

  @Post('logout-all')
  @HttpCode(204)
  async logoutEverywhere(
    @CurrentSession() session: StoredSession,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logoutEverywhere(session);
    clearSessionCookie(response);
  }
}

import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { OriginGuard } from './http/origin.guard.js';
import { SessionGuard } from './http/session.guard.js';
import { LoginThrottleRepository } from './login-throttle.repository.js';
import { LoginThrottleService } from './login-throttle.service.js';
import { SecondFactorService } from './second-factor.service.js';

/** Both guards are global: every route is protected unless it says otherwise. */
@Module({
  controllers: [AuthController],
  providers: [
    AuthRepository,
    AuthService,
    SecondFactorService,
    LoginThrottleRepository,
    LoginThrottleService,
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class AuthModule {}

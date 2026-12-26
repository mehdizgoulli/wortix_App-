import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { StoredSession } from '../auth.repository.js';

const sessions = new WeakMap<Request, StoredSession>();

export function rememberSession(request: Request, session: StoredSession): void {
  sessions.set(request, session);
}

/** The session that `SessionGuard` found for this request. */
export const CurrentSession = createParamDecorator(
  (_data: unknown, context: ExecutionContext): StoredSession => {
    const session = sessions.get(context.switchToHttp().getRequest<Request>());
    if (!session) throw new Error('CurrentSession was used on a public route');
    return session;
  },
);

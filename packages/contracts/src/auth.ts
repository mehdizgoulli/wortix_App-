import { z } from 'zod';

export const emailSchema = z.string().max(254).trim().toLowerCase().pipe(z.email());

export const loginRequestSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(512),
  /** Six digits from the authenticator app, or a recovery code. */
  code: z.string().min(1).max(64),
});

export const currentUserSchema = z.object({ email: z.string() });

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type CurrentUser = z.infer<typeof currentUserSchema>;

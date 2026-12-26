import { z } from 'zod';

/** RFC 9457 error body. The web app maps `code` to a German message. */
export const problemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.int().min(400).max(599),
  code: z.string().regex(/^[A-Z][A-Z0-9_]*$/),
});

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

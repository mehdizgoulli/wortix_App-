import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Options } from 'pino-http';

const withoutQuery = (url: string | undefined): string | undefined => url?.split('?', 1)[0];

/** Only listed fields are logged, so headers, cookies, bodies and query strings never are. */
export const httpLoggerOptions: Options = {
  genReqId: (_request: IncomingMessage, response: ServerResponse) => {
    const id = randomUUID();
    response.setHeader('X-Request-Id', id);
    return id;
  },
  autoLogging: { ignore: (request) => request.url?.startsWith('/health/') ?? false },
  wrapSerializers: false,
  serializers: {
    req: (request: IncomingMessage) => ({
      id: request.id,
      method: request.method,
      url: withoutQuery(request.url),
    }),
    res: (response: ServerResponse) => ({ statusCode: response.statusCode }),
  },
};

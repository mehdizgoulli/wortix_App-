import { SetMetadata } from '@nestjs/common';

export const PUBLIC_REASON = 'publicReason';

/** Opens a route to everyone. The reason is required, so nobody does it by accident. */
export const Public = (reason: string) => SetMetadata(PUBLIC_REASON, reason);

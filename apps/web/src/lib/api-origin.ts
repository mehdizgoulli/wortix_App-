/** Where the API listens for this server. The browser never sees it. Containers set API_ORIGIN. */
export const apiOrigin = (): string => process.env.API_ORIGIN ?? 'http://127.0.0.1:4000';

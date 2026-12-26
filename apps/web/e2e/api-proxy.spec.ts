import { expect, test } from '@playwright/test';

test('a client cannot fake its address to get around the login limit', async ({ request }) => {
  const statuses: number[] = [];
  // More than the 20 attempts one address has, each with another email and another faked address.
  for (let attempt = 1; attempt <= 21; attempt++) {
    const response = await request.post('/api/v1/auth/login', {
      headers: {
        origin: 'http://localhost:3100',
        'x-forwarded-for': `198.51.100.${String(attempt)}`,
      },
      data: { email: `konto${String(attempt)}@example.org`, password: 'falsch', code: '000000' },
    });
    statuses.push(response.status());
  }

  expect(statuses.at(-1)).toBe(429);
});

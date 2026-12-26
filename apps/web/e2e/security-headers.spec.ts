import { expect } from '@playwright/test';
import { test } from './test';

test('pages send strict security headers and a new nonce every time', async ({ request }) => {
  const [first, second] = [await request.get('/anmelden'), await request.get('/anmelden')];
  const headers = first.headers();

  expect(headers).toMatchObject({
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'cross-origin-opener-policy': 'same-origin',
  });
  expect(headers['permissions-policy']).toContain('microphone=()');
  expect(headers).not.toHaveProperty('x-powered-by');
  expect(headers['content-security-policy']).toMatch(/script-src 'self' 'nonce-[\w+/=]{24}'/);
  expect(headers['content-security-policy']).not.toBe(second.headers()['content-security-policy']);
});

test('an injected script does not run', async ({ page, blockedByPolicy }) => {
  await page.goto('/anmelden');

  await page.evaluate(() => {
    const button = document.createElement('button');
    button.setAttribute('onclick', 'document.title = "hacked"');
    document.body.append(button);
    button.click();
  });

  await expect.poll(() => blockedByPolicy.length).toBe(1);
  await expect(page).toHaveTitle('Anmelden · Wortix');
  blockedByPolicy.length = 0;
});

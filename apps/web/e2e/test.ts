import { test as base } from '@playwright/test';

/** Every test also fails when the browser had to block something. */
export const test = base.extend<{ blockedByPolicy: string[] }>({
  blockedByPolicy: [
    async ({ page }, use) => {
      const blocked: string[] = [];
      page.on('console', (message) => {
        if (message.text().includes('Content Security Policy')) blocked.push(message.text());
      });
      await use(blocked);
      base.expect(blocked).toEqual([]);
    },
    { auto: true },
  ],
});

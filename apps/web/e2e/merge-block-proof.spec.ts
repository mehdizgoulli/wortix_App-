import { expect, test } from '@playwright/test';

test('fails on purpose to prove that main is protected', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Falscher Titel');
});

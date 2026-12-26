import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { logIn, RECOVERY_CODES } from './log-in';
import { test } from './test';

test('the dictionary data is credited on a page that every page links to', async ({ page }) => {
  await logIn(page, RECOVERY_CODES.sources);

  await page.getByRole('link', { name: 'Quellen' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quellen');
  await expect(page.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

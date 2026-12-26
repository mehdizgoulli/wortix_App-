import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const LIGHT_PAGE = 'rgb(250, 250, 249)';
const DARK_PAGE = 'rgb(22, 22, 24)';

for (const [colorScheme, background] of [
  ['light', LIGHT_PAGE],
  ['dark', DARK_PAGE],
] as const) {
  test(`start page follows the ${colorScheme} system setting and is accessible`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Willkommen bei Wortix');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('body')).toHaveCSS('background-color', background);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test('the theme can be changed with the keyboard and stays after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Zum Inhalt' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Automatisch' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);

  await page.reload();

  await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);
});

test('an unknown address shows a German page with a way back', async ({ page }) => {
  const response = await page.goto('/gibt-es-nicht');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Diese Seite gibt es nicht');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('link', { name: 'Zur Startseite' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Willkommen bei Wortix');
});

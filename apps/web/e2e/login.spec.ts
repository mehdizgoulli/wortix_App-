import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { logIn, OTHER, OWNER, RECOVERY_CODES } from './log-in';
import { test } from './test';

const heading = 'Anmelden';

test('the owner logs in with the keyboard and logs out again', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/anmelden');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByLabel('E-Mail').focus();
  for (const text of [OWNER.email, OWNER.password, RECOVERY_CODES.logout]) {
    await page.keyboard.type(text);
    await page.keyboard.press('Tab');
  }
  await expect(page.getByRole('button', { name: 'Anmelden' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Willkommen bei Wortix');
  await expect(page).toHaveURL('/');
  await expect(page.getByText(OWNER.email)).toBeVisible();

  await page.getByRole('button', { name: 'Abmelden', exact: true }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
  await page.goto('/');
  await expect(page).toHaveURL('/anmelden');
});

test('a wrong login shows one German message and keeps the email', async ({ page }) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail').fill('niemand@example.org');
  await page.getByLabel('Passwort').fill('falsches Passwort');
  await page.getByLabel('Code').fill('123456');
  await page.getByRole('button', { name: 'Anmelden' }).click();

  // Next.js has its own empty alert for page changes.
  await expect(page.getByRole('alert').filter({ hasText: 'falsch' })).toBeVisible();
  await expect(page.getByLabel('E-Mail')).toHaveValue('niemand@example.org');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('empty and wrong fields show a German message that belongs to the field', async ({ page }) => {
  await page.goto('/anmelden');
  const email = page.getByLabel('E-Mail');
  const password = page.getByLabel('Passwort');
  const code = page.getByLabel('Code');
  const submit = page.getByRole('button', { name: 'Anmelden' });

  await submit.click();

  for (const field of [email, password, code]) {
    await expect(field).toHaveAccessibleDescription(/Bitte füll dieses Feld aus/);
    await expect(field).toHaveAttribute('aria-invalid', 'true');
  }
  await expect(email).toBeFocused();
  await expect(code).toHaveAccessibleDescription(/Sechs Zahlen aus deiner App/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await email.fill('lernende');
  await password.fill('falsches Passwort');
  await expect(password).toHaveAccessibleDescription('');
  await submit.click();

  await expect(email).toHaveAccessibleDescription(/ganze E-Mail-Adresse/);
  await expect(email).toBeFocused();
});

test('"log out everywhere" also ends the session in another browser', async ({ page, browser }) => {
  const otherBrowser = await browser.newContext();
  const otherPage = await otherBrowser.newPage();
  await logIn(page, RECOVERY_CODES.firstDevice, OTHER);
  await logIn(otherPage, RECOVERY_CODES.secondDevice, OTHER);

  await page.getByRole('button', { name: 'Auf allen Geräten abmelden' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
  await otherPage.reload();

  await expect(otherPage).toHaveURL('/anmelden');
  await otherBrowser.close();
});

test('logging out works when the session has already ended', async ({ page, context }) => {
  await logIn(page, RECOVERY_CODES.ended);
  await context.clearCookies();

  await page.getByRole('button', { name: 'Abmelden', exact: true }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
});

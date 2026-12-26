import { expect, type Page } from '@playwright/test';

/** Made by `apps/api/test/e2e-server.ts`. Each code works once, so each test has its own. */
export const RECOVERY_CODES = {
  home: 'AAAA-AAAA-AAAA-AAAA',
  logout: 'BBBB-BBBB-BBBB-BBBB',
  firstDevice: 'CCCC-CCCC-CCCC-CCCC',
  secondDevice: 'DDDD-DDDD-DDDD-DDDD',
  ended: 'EEEE-EEEE-EEEE-EEEE',
  sources: 'FFFF-FFFF-FFFF-FFFF',
  learning: 'GGGG-GGGG-GGGG-GGGG',
  reviewing: 'HHHH-HHHH-HHHH-HHHH',
  reporting: 'IIII-IIII-IIII-IIII',
} as const;

export const OWNER = { email: 'lernende@example.org', password: 'grüner Apfelbaum 7' };
/** A second account, so "log out everywhere" does not disturb the other tests. */
export const OTHER = { email: 'andere@example.org', password: 'grüner Apfelbaum 7' };
/** Each learning test changes what is due, so each has its own account. */
export const LEARNER = { email: 'lernen@example.org', password: OWNER.password };
/** Has two reviews that are due: article and meaning of `Kollege`. */
export const REVIEWER = { email: 'wiederholen@example.org', password: OWNER.password };
export const REPORTER = { email: 'melden@example.org', password: OWNER.password };

export async function logIn(page: Page, code: string, { email, password } = OWNER): Promise<void> {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail').fill(email);
  await page.getByLabel('Passwort').fill(password);
  await page.getByLabel('Code').fill(code);
  await page.getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Willkommen bei Wortix');
}

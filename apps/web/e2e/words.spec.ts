import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { LEARNER, logIn, RECOVERY_CODES, REPORTER, REVIEWER } from './log-in';
import { test } from './test';

interface Word {
  noun: { article: 'der' | 'die' | 'das'; lemma: string };
  definition: string;
  example: string;
}

const file = resolve(import.meta.dirname, '../../api/content/nouns.json');
const words = JSON.parse(readFileSync(file, 'utf8')) as Word[];

const KEYS = { der: '1', die: '2', das: '3' };

const questionHeading = (page: Page) => page.getByRole('heading', { level: 2 });
const accessibilityProblems = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations;

/** The learner knows every word. Found by its definition, as in the app. */
async function currentWord(page: Page): Promise<Word> {
  const text = await page.getByRole('main').innerText();
  const word = words.find(({ definition }) => text.includes(definition));
  if (!word) throw new Error(`Unknown question: ${text}`);
  return word;
}

const gapOf = (example: string): string => /\[([^~\]]+)/.exec(example)?.[1] ?? '';

test('twelve new words can be learned with the keyboard only', async ({ page }) => {
  test.setTimeout(90_000);
  await logIn(page, RECOVERY_CODES.learning, LEARNER);
  await page.getByRole('link', { name: 'Neue Wörter lernen (12)' }).focus();
  await page.keyboard.press('Enter');

  const checked = new Set<string>();
  const end = page.getByText('Gut gemacht!');
  const seen: string[] = [];
  await expect(questionHeading(page)).toBeVisible();

  while (!(await end.isVisible())) {
    const heading = await questionHeading(page).innerText();
    const word = await currentWord(page);
    if (!checked.has(heading)) {
      checked.add(heading);
      expect(await accessibilityProblems(page)).toEqual([]);
    }

    if (heading === 'Das ist neu') {
      seen.push(word.noun.lemma);
      await page.keyboard.press('Enter');
    } else {
      if (heading === 'Welcher Artikel passt?') {
        // Plural, example and phrase can give away the gender.
        await expect(page.getByText('Plural:')).toHaveCount(0);
        await expect(page.getByText('Beispiel:')).toHaveCount(0);
        await page.keyboard.press(KEYS[word.noun.article]);
      } else {
        const isMeaning = heading === 'Welches Wort ist das?';
        await page.keyboard.type(isMeaning ? word.noun.lemma : gapOf(word.example));
        await page.keyboard.press('Enter');
      }
      await expect(questionHeading(page)).toHaveText('✓ Richtig!');
      await expect(page.getByText('Plural:').first()).toBeVisible();
      await page.keyboard.press('Enter');
    }
    // The next screen is there when the old heading or word is gone.
    await expect
      .poll(async () => {
        if (await end.isVisible()) return true;
        const now = await questionHeading(page).innerText();
        if (now === '✓ Richtig!') return false;
        return now !== heading || (await currentWord(page)).definition !== word.definition;
      })
      .toBe(true);
  }

  expect(new Set(seen).size).toBe(12);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Für heute bist du fertig.')).toBeVisible();
});

test('reviews show mistakes with the solution and accept a second right word', async ({ page }) => {
  await logIn(page, RECOVERY_CODES.reviewing, REVIEWER);
  await page.getByRole('link', { name: 'Wiederholen (2)' }).click();

  await expect(questionHeading(page)).toHaveText('Welcher Artikel passt?');
  await page.getByRole('button', { name: 'das' }).click();
  await expect(questionHeading(page)).toHaveText('✗ Noch nicht richtig.');
  await expect(page.getByText('Richtig ist: der Kollege')).toBeVisible();
  await expect(page.getByText('Frau: die Kollegin, die Kolleginnen')).toBeVisible();
  await expect(page.getByText('Die Frage kommt morgen wieder.')).toBeVisible();
  expect(await accessibilityProblems(page)).toEqual([]);
  await page.getByRole('button', { name: 'Weiter' }).click();

  await expect(questionHeading(page)).toHaveText('Welches Wort ist das?');
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.getByLabel('Deine Antwort')).toHaveAccessibleDescription(
    /Bitte füll dieses Feld aus/,
  );
  await page.getByLabel('Deine Antwort').fill('mitarbeiter');
  await page.keyboard.press('Enter');
  await expect(questionHeading(page)).toHaveText('✓ Richtig!');
  await expect(page.getByText('Das passt auch: der Mitarbeiter')).toBeVisible();
  await expect(page.getByText('Wir suchen: der Kollege')).toBeVisible();
  await expect(page.getByText('Nomen schreibt man groß.')).toBeVisible();
  await page.keyboard.press('Enter');

  await expect(page.getByText('Fertig! 1 von 2 Antworten waren richtig.')).toBeVisible();
});

test('a reported word is not taught any more', async ({ page }) => {
  await logIn(page, RECOVERY_CODES.reporting, REPORTER);
  await page.goto('/lernen');
  // The keys work as soon as the page has moved the focus.
  await expect(questionHeading(page)).toBeFocused();
  const { definition } = await currentWord(page);

  await page.keyboard.press('?');
  await expect(page.getByText('diese Hilfe zeigen')).toBeVisible();
  await page.getByRole('button', { name: 'Fehler melden' }).click();
  await expect(page.getByText('Danke. Das Wort kommt erst nach einer Prüfung')).toBeVisible();
  expect(await accessibilityProblems(page)).toEqual([]);
  await page.keyboard.press('Enter');

  await expect(page.getByText(definition)).toHaveCount(0);
  await page.reload();
  await expect(questionHeading(page)).toHaveText('Das ist neu');
  await expect(page.getByText(definition)).toHaveCount(0);
});

import type { Article } from './article.js';

export interface EndingHint {
  ending: string;
  article: Article;
  /** The word does not follow the rule and has to be remembered. */
  isException: boolean;
}

/** Real suffixes. They are almost always right, so a word that differs just has another ending. */
const SAFE_ENDINGS: readonly (readonly [string, Article])[] = [
  ['ung', 'die'],
  ['heit', 'die'],
  ['keit', 'die'],
  ['schaft', 'die'],
  ['tät', 'die'],
  ['ion', 'die'],
  ['chen', 'das'],
  ['lein', 'das'],
  ['ling', 'der'],
  ['ismus', 'der'],
];

/** What is left must be able to stand as a stem. `Sprung` is not `Spr` and `-ung`. */
const hasVowel = (stem: string): boolean => /[aeiouäöüy]/i.test(stem);

/** Shown only when it helps: the rule fits, or the word is a known kind of exception. */
export function findEndingHint(lemma: string, article: Article): EndingHint | null {
  const safe = SAFE_ENDINGS.find(
    ([ending, ruleArticle]) =>
      ruleArticle === article && lemma.endsWith(ending) && hasVowel(lemma.slice(0, -ending.length)),
  );
  if (safe) return { ending: safe[0], article, isException: false };

  // Not for `Kaffee` or `Idee`, where the `e` belongs to a long vowel.
  if (!/[^aeiouäöü]e$/i.test(lemma)) return null;
  return { ending: 'e', article: 'die', isException: article !== 'die' };
}

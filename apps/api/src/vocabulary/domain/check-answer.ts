/** How exactly a right answer was written. */
export type AnswerCheck = 'WRONG' | 'RIGHT' | 'RIGHT_BUT_SMALL_LETTER';

const LEADING_ARTICLE = /^(der|die|das) (?=.)/i;

/** `ae` for `ä` and a missing hyphen are typing habits, not mistakes. */
const simplify = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replaceAll('ß', 'ss')
    .replaceAll('-', '');

const tidy = (text: string): string => text.normalize('NFC').trim().replaceAll(/\s+/g, ' ');

export function checkNoun(answer: string, expected: string): AnswerCheck {
  const noun = tidy(answer).replace(LEADING_ARTICLE, '');
  if (simplify(noun) !== simplify(expected)) return 'WRONG';
  const first = noun.charAt(0);
  return first === first.toUpperCase() ? 'RIGHT' : 'RIGHT_BUT_SMALL_LETTER';
}

/** For small words such as `einen`. A capital letter does not matter. */
export const checkSmallWord = (answer: string, expected: string): AnswerCheck =>
  simplify(tidy(answer)) === simplify(expected) ? 'RIGHT' : 'WRONG';

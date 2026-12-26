import { describe, expect, it } from 'vitest';
import type { TaughtWord } from '../../lexicon/domain/taught-word.js';
import { buildQuestion, buildWordCard } from './build-question.js';
import { gradeAnswer } from './grade-answer.js';

const KOLLEGE: TaughtWord = {
  id: '019b0000-0000-7000-8000-000000000001',
  noun: { article: 'der', word: 'Kollege', plural: 'Kollegen' },
  isPluralRare: false,
  female: { article: 'die', word: 'Kollegin', plural: 'Kolleginnen' },
  accepted: [{ article: 'der', word: 'Mitarbeiter', plural: 'Mitarbeiter' }],
  emoji: '🧑‍💼',
  definition: 'Diese Person arbeitet mit dir in derselben Firma.',
  example: { before: 'Ich frage ', gap: 'meinen', hint: 'mein', after: ' Kollegen.' },
  phrase: 'einen Kollegen fragen',
  confusableGroup: null,
};

describe('buildQuestion', () => {
  it('hides article, plural, example and phrase in the article question', () => {
    expect(buildQuestion('ARTIKEL', KOLLEGE)).toEqual({
      kind: 'ARTIKEL',
      wordId: KOLLEGE.id,
      emoji: KOLLEGE.emoji,
      definition: KOLLEGE.definition,
      word: 'Kollege',
    });
  });

  it('hides the word in the meaning question and the gap in the sentence', () => {
    expect(JSON.stringify(buildQuestion('BEDEUTUNG', KOLLEGE))).not.toContain('Kolleg');
    expect(JSON.stringify(buildQuestion('SATZ', KOLLEGE))).not.toContain('meinen');
  });
});

describe('buildWordCard', () => {
  it('shows the whole word with the full sentence', () => {
    expect(buildWordCard(KOLLEGE)).toMatchObject({
      noun: KOLLEGE.noun,
      example: 'Ich frage meinen Kollegen.',
      endingHint: { ending: 'e', isException: true },
    });
  });
});

describe('gradeAnswer', () => {
  it('grades the article', () => {
    expect(gradeAnswer('ARTIKEL', KOLLEGE, 'der')).toMatchObject({ isCorrect: true });
    expect(gradeAnswer('ARTIKEL', KOLLEGE, 'die')).toMatchObject({
      isCorrect: false,
      expected: 'der',
    });
  });

  it('accepts another word that fits and still names the expected one', () => {
    expect(gradeAnswer('BEDEUTUNG', KOLLEGE, 'mitarbeiter')).toEqual({
      isCorrect: true,
      expected: 'Kollege',
      alsoRight: KOLLEGE.accepted[0],
      isSmallLetter: true,
    });
    expect(gradeAnswer('BEDEUTUNG', KOLLEGE, 'Kollegin')).toMatchObject({
      isCorrect: true,
      alsoRight: KOLLEGE.female,
    });
    expect(gradeAnswer('BEDEUTUNG', KOLLEGE, 'Freund')).toMatchObject({
      isCorrect: false,
      alsoRight: null,
    });
  });

  it('grades the form in the sentence', () => {
    expect(gradeAnswer('SATZ', KOLLEGE, 'meinen')).toMatchObject({ isCorrect: true });
    expect(gradeAnswer('SATZ', KOLLEGE, 'mein')).toMatchObject({
      isCorrect: false,
      expected: 'meinen',
    });
  });

  it('accepts another word in a sentence only if it has the same article', () => {
    const example = { before: 'Mein ', gap: 'Kollege', hint: null, after: ' ist heute krank.' };

    expect(gradeAnswer('SATZ', { ...KOLLEGE, example }, 'Mitarbeiter')).toMatchObject({
      isCorrect: true,
      expected: 'Kollege',
    });
    expect(gradeAnswer('SATZ', { ...KOLLEGE, example }, 'Kollegin').isCorrect).toBe(false);
  });
});

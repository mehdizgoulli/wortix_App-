import type { Question, WordCard } from '@wortix/contracts';
import { findEndingHint } from '../../lexicon/domain/ending-hint.js';
import { fullSentence } from '../../lexicon/domain/example.js';
import type { TaughtWord } from '../../lexicon/domain/taught-word.js';
import type { QuestionKind } from './grade-answer.js';

/** Contains nothing that gives the answer away. */
export function buildQuestion(kind: QuestionKind, word: TaughtWord): Question {
  const base = { wordId: word.id, emoji: word.emoji, definition: word.definition };
  switch (kind) {
    case 'ARTIKEL':
      return { kind, ...base, word: word.noun.word };
    case 'BEDEUTUNG':
      return { kind, ...base };
    case 'SATZ': {
      const { before, after, hint } = word.example;
      return { kind, ...base, before, after, hint };
    }
  }
}

export const buildWordCard = (word: TaughtWord): WordCard => ({
  id: word.id,
  noun: word.noun,
  isPluralRare: word.isPluralRare,
  female: word.female,
  emoji: word.emoji,
  definition: word.definition,
  example: fullSentence(word.example),
  phrase: word.phrase,
  endingHint: findEndingHint(word.noun.word, word.noun.article),
});

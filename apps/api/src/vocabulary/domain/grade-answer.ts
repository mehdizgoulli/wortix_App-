import type { NounForms, TaughtWord } from '../../lexicon/domain/taught-word.js';
import { checkNoun, checkSmallWord } from './check-answer.js';

export type QuestionKind = 'ARTIKEL' | 'BEDEUTUNG' | 'SATZ';

export interface Grade {
  isCorrect: boolean;
  expected: string;
  alsoRight: NounForms | null;
  isSmallLetter: boolean;
}

export function gradeAnswer(kind: QuestionKind, word: TaughtWord, answer: string): Grade {
  switch (kind) {
    case 'ARTIKEL':
      return gradeSmallWord(answer, word.noun.article);
    case 'BEDEUTUNG':
      return gradeNoun(answer, word.noun.word, otherNouns(word));
    case 'SATZ':
      return word.example.hint === null
        ? gradeNoun(answer, word.example.gap, otherNouns(word).filter(hasArticle(word)))
        : gradeSmallWord(answer, word.example.gap);
  }
}

const otherNouns = ({ female, accepted }: TaughtWord): NounForms[] =>
  female ? [female, ...accepted] : accepted;

/** Otherwise `Das Besprechung beginnt um drei` would be right. */
const hasArticle =
  ({ noun }: TaughtWord) =>
  ({ article }: NounForms): boolean =>
    article === noun.article;

const gradeSmallWord = (answer: string, expected: string): Grade => ({
  isCorrect: checkSmallWord(answer, expected) === 'RIGHT',
  expected,
  alsoRight: null,
  isSmallLetter: false,
});

function gradeNoun(answer: string, expected: string, others: NounForms[]): Grade {
  const check = checkNoun(answer, expected);
  const alsoRight =
    check === 'WRONG'
      ? (others.find((noun) => checkNoun(answer, noun.word) !== 'WRONG') ?? null)
      : null;
  const finalCheck = alsoRight ? checkNoun(answer, alsoRight.word) : check;
  return {
    isCorrect: finalCheck !== 'WRONG',
    expected,
    alsoRight,
    isSmallLetter: finalCheck === 'RIGHT_BUT_SMALL_LETTER',
  };
}

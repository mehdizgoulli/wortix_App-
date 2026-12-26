import { fullSentence, parseExample } from './example.js';

interface WordTexts {
  lemma: string;
  definition: string;
  example: string;
}

const DEFINITION_MAX_WORDS = 12;
const EXAMPLE_MIN_WORDS = 5;
const EXAMPLE_MAX_WORDS = 12;

/** At the start of a definition they stand for the word itself and give away its gender. */
const GENDER_PRONOUN =
  /^(?:[Ee]r|[Ss]ie|[Ee]s|[Ii]h[nmr]|[Dd]iese[rs]?|[Dd]er|[Dd]as)[\s,]+(?!\p{Lu})/u;

const countWords = (text: string): number => text.match(/[\p{L}\p{N}-]+/gu)?.length ?? 0;

/** Rules that a machine can check. A person or a reviewer still has to read every text. */
export function findWordTextProblems({ lemma, definition, example }: WordTexts): string[] {
  const problems: string[] = [];
  if (countWords(definition) > DEFINITION_MAX_WORDS) problems.push('definition is too long');
  if (definition.toLowerCase().includes(lemma.toLowerCase())) {
    problems.push('definition contains the word');
  }
  if (GENDER_PRONOUN.test(definition)) problems.push('definition reveals the gender');

  const parsed = parseExample(example);
  if (!parsed) return [...problems, 'example needs exactly one gap'];
  const length = countWords(fullSentence(parsed));
  if (length < EXAMPLE_MIN_WORDS || length > EXAMPLE_MAX_WORDS) {
    problems.push('example is too short or too long');
  }
  return problems;
}

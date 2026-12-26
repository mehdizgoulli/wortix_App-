import { z } from 'zod';

export const articleSchema = z.enum(['der', 'die', 'das']);

/** A noun is never shown without its article. `plural` is null if it has none. */
export const nounSchema = z.object({
  article: articleSchema,
  word: z.string(),
  plural: z.string().nullable(),
});

/** Everything about a word. Sent only when nothing is asked, or after the answer. */
export const wordCardSchema = z.object({
  id: z.uuid(),
  noun: nounSchema,
  isPluralRare: z.boolean(),
  female: nounSchema.nullable(),
  emoji: z.string(),
  definition: z.string(),
  example: z.string(),
  phrase: z.string(),
  endingHint: z
    .object({ ending: z.string(), article: articleSchema, isException: z.boolean() })
    .nullable(),
});

const questionBase = { wordId: z.uuid(), emoji: z.string(), definition: z.string() };

/** Without plural, example and phrase, because they can give away the gender. */
const articleQuestionSchema = z.object({
  kind: z.literal('ARTIKEL'),
  ...questionBase,
  word: z.string(),
});

const meaningQuestionSchema = z.object({ kind: z.literal('BEDEUTUNG'), ...questionBase });

const sentenceQuestionSchema = z.object({
  kind: z.literal('SATZ'),
  ...questionBase,
  before: z.string(),
  after: z.string(),
  /** The basic form to change, for example `ein`. Null if the noun itself is missing. */
  hint: z.string().nullable(),
});

export const questionSchema = z.discriminatedUnion('kind', [
  articleQuestionSchema,
  meaningQuestionSchema,
  sentenceQuestionSchema,
]);

export const learningTaskSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('SEHEN'), wordId: z.uuid(), word: wordCardSchema }),
  articleQuestionSchema,
  meaningQuestionSchema,
  sentenceQuestionSchema,
]);

export const todaySchema = z.object({
  dueReviews: z.int().min(0),
  /** One task per word: started words first, then new ones. */
  tasks: z.array(learningTaskSchema),
});

export const nextQuestionSchema = z.object({ next: questionSchema.nullable() });

const answerFields = {
  answer: z.string().min(1).max(100),
  durationMs: z.int().min(0).max(3_600_000),
};

export const learningAnswerSchema = z.strictObject({
  step: z.enum(['ARTIKEL', 'BEDEUTUNG', 'SATZ']),
  ...answerFields,
});

export const reviewAnswerSchema = z.strictObject(answerFields);

export const answerResultSchema = z.object({
  isCorrect: z.boolean(),
  expected: z.string(),
  /** Another noun that is right too. The expected word is always shown as well. */
  alsoRight: nounSchema.nullable(),
  /** Right, but the noun was written with a small letter. */
  isSmallLetter: z.boolean(),
  word: wordCardSchema,
});

export const learningResultSchema = answerResultSchema.extend(nextQuestionSchema.shape);

export const dueReviewsSchema = z.object({
  total: z.int().min(0),
  reviews: z.array(z.object({ cardId: z.uuid(), question: questionSchema })),
});

export type Noun = z.infer<typeof nounSchema>;
export type WordCard = z.infer<typeof wordCardSchema>;
export type Question = z.infer<typeof questionSchema>;
export type LearningTask = z.infer<typeof learningTaskSchema>;
export type Today = z.infer<typeof todaySchema>;
export type NextQuestion = z.infer<typeof nextQuestionSchema>;
export type LearningAnswer = z.infer<typeof learningAnswerSchema>;
export type ReviewAnswer = z.infer<typeof reviewAnswerSchema>;
export type AnswerResult = z.infer<typeof answerResultSchema>;
export type LearningResult = z.infer<typeof learningResultSchema>;
export type DueReviews = z.infer<typeof dueReviewsSchema>;

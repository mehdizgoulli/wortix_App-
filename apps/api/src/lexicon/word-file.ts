import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import { ARTICLES } from './domain/article.js';

const NOUNS_FILE = resolve(import.meta.dirname, '../../content/nouns.json');

/** Points to one lexicon entry. The import stops if the dictionary data says something else. */
const nounReferenceSchema = z.strictObject({
  article: z.enum(ARTICLES),
  lemma: z.string().min(1),
  plural: z.string().min(1).nullable(),
});

const wordSchema = z.strictObject({
  noun: nounReferenceSchema,
  isPluralRare: z.boolean().default(false),
  female: nounReferenceSchema.optional(),
  accepted: z.array(nounReferenceSchema).default([]),
  emoji: z.string().min(1),
  definition: z.string().min(1),
  example: z.string().min(1),
  phrase: z.string().min(1),
  topic: z.enum(['ALLTAG', 'TERMINE', 'BANK', 'FREUNDE', 'ARBEIT']),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  confusableGroup: z.string().optional(),
});

export type NounReference = z.infer<typeof nounReferenceSchema>;
export type WordContent = z.infer<typeof wordSchema>;

export const readWordFile = async (): Promise<WordContent[]> =>
  z.array(wordSchema).parse(JSON.parse(await readFile(NOUNS_FILE, 'utf8')));

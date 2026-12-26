import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { articleOf } from './domain/article.js';
import { parseExample } from './domain/example.js';
import type { Gender } from './domain/read-nouns.js';
import type { NounForms, TaughtWord } from './domain/taught-word.js';

const entrySelect = { lemma: true, gender: true, plurals: true } as const;

const wordSelect = {
  id: true,
  plural: true,
  isPluralRare: true,
  emoji: true,
  definition: true,
  example: true,
  phrase: true,
  confusableGroup: true,
  lexiconEntry: { select: entrySelect },
  femaleEntry: { select: entrySelect },
  acceptedEntries: { select: entrySelect },
} as const satisfies Prisma.WordSelect;

type WordRow = Prisma.WordGetPayload<{ select: typeof wordSelect }>;

/** Only words that are in the word file and have a verified article are ever taught. */
const TAUGHT = {
  isActive: true,
  lexiconEntry: { status: 'VERIFIED' },
} as const satisfies Prisma.WordWhereInput;

@Injectable()
export class WordRepository {
  constructor(private readonly database: DatabaseService) {}

  async find(id: string): Promise<TaughtWord | undefined> {
    return (await this.findMany([id]))[0];
  }

  async findMany(ids: string[]): Promise<TaughtWord[]> {
    const rows = await this.database.word.findMany({
      where: { ...TAUGHT, id: { in: ids } },
      select: wordSelect,
    });
    return rows.map(toTaughtWord);
  }

  async findNext(knownIds: string[], limit: number): Promise<TaughtWord[]> {
    const rows = await this.database.word.findMany({
      where: { ...TAUGHT, id: { notIn: knownIds } },
      select: wordSelect,
      orderBy: { position: 'asc' },
      take: limit,
    });
    return rows.map(toTaughtWord);
  }

  async findIdsNotTaught(): Promise<string[]> {
    const rows = await this.database.word.findMany({
      where: { NOT: TAUGHT },
      select: { id: true },
    });
    return rows.map(({ id }) => id);
  }
}

function toTaughtWord({
  lexiconEntry,
  femaleEntry,
  acceptedEntries,
  plural,
  example,
  ...texts
}: WordRow): TaughtWord {
  const parsed = parseExample(example);
  if (!parsed) throw new Error(`Word ${texts.id} has a broken example`);
  return {
    ...texts,
    noun: { ...toForms(lexiconEntry), plural },
    female: femaleEntry && toForms(femaleEntry),
    accepted: acceptedEntries.map(toForms),
    example: parsed,
  };
}

function toForms(entry: { lemma: string; gender: Gender | null; plurals: string[] }): NounForms {
  if (!entry.gender) throw new Error(`${entry.lemma} has no gender`);
  return {
    article: articleOf(entry.gender),
    word: entry.lemma,
    plural: entry.plurals[0] ?? null,
  };
}

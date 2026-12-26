import type { DatabaseService } from '../core/database.service.js';
import { genderOf } from './domain/article.js';
import { findWordTextProblems } from './domain/word-text-problems.js';
import type { NounReference, WordContent } from './word-file.js';

const TRANSACTION_TIMEOUT_MS = 60_000;

export class WordContentError extends Error {
  override name = 'WordContentError';
}

type FindEntryId = (reference: NounReference) => string | undefined;

const nameOf = ({ article, lemma, plural }: NounReference): string =>
  `${article} ${lemma}, ${plural ?? 'no plural'}`;

const referencesOf = ({ noun, female, accepted }: WordContent): NounReference[] => [
  noun,
  ...(female ? [female] : []),
  ...accepted,
];

export class WordImporter {
  constructor(private readonly database: DatabaseService) {}

  /** The file is the truth: changed words are updated, words that are gone are no longer taught. */
  async importWords(words: readonly WordContent[]): Promise<void> {
    const findEntryId = await this.loadEntries(words);
    const problems = words.flatMap((word) => findProblems(word, findEntryId));
    if (problems.length > 0) {
      throw new WordContentError(['The words were not changed.', ...problems].join('\n  - '));
    }

    const rows = words.map((word, position) => toRow(word, position, findEntryId));
    await this.database.$transaction(
      async (transaction) => {
        await transaction.word.updateMany({ data: { isActive: false } });
        for (const { acceptedIds, ...row } of rows) {
          await transaction.word.upsert({
            where: { lexiconEntryId: row.lexiconEntryId },
            create: { ...row, acceptedEntries: { connect: acceptedIds } },
            update: { ...row, acceptedEntries: { set: acceptedIds } },
          });
        }
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  }

  private async loadEntries(words: readonly WordContent[]): Promise<FindEntryId> {
    const lemmas = [...new Set(words.flatMap(referencesOf).map(({ lemma }) => lemma))];
    const entries = await this.database.lexiconEntry.findMany({
      where: { lemma: { in: lemmas }, partOfSpeech: 'NOUN', status: 'VERIFIED' },
      select: { id: true, lemma: true, gender: true, plurals: true },
    });
    return ({ article, lemma, plural }) =>
      entries.find(
        (entry) =>
          entry.lemma === lemma &&
          entry.gender === genderOf(article) &&
          (plural === null ? entry.plurals.length === 0 : entry.plurals.includes(plural)),
      )?.id;
  }
}

function findProblems(word: WordContent, findEntryId: FindEntryId): string[] {
  const unknown = referencesOf(word)
    .filter((reference) => findEntryId(reference) === undefined)
    .map((reference) => `not in the dictionary data: ${nameOf(reference)}`);
  const texts = findWordTextProblems({ lemma: word.noun.lemma, ...word });
  return [...unknown, ...texts].map((problem) => `${word.noun.lemma}: ${problem}`);
}

function toRow(word: WordContent, position: number, findEntryId: FindEntryId) {
  const idOf = (reference: NounReference): string => {
    const id = findEntryId(reference);
    if (id === undefined) throw new WordContentError(`Unknown noun: ${nameOf(reference)}`);
    return id;
  };
  const { noun, female, accepted, confusableGroup, ...texts } = word;
  return {
    ...texts,
    lexiconEntryId: idOf(noun),
    plural: noun.plural,
    femaleEntryId: female ? idOf(female) : null,
    acceptedIds: accepted.map((reference) => ({ id: idOf(reference) })),
    confusableGroup: confusableGroup ?? null,
    position,
    isActive: true,
  };
}

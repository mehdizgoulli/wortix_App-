import type { DatabaseService } from '../core/database.service.js';
import type { Noun } from './domain/read-nouns.js';

/** Small enough for the query time limit of the database connection. */
const BATCH_SIZE = 5_000;

export class LexiconRepository {
  constructor(private readonly database: DatabaseService) {}

  /** Nouns that are already there stay as they are, so this can run again at any time. */
  async addNouns(nouns: readonly Noun[], source: string): Promise<number> {
    let added = 0;
    for (let start = 0; start < nouns.length; start += BATCH_SIZE) {
      const { count } = await this.database.lexiconEntry.createMany({
        data: nouns
          .slice(start, start + BATCH_SIZE)
          .map((noun) => ({ ...noun, partOfSpeech: 'NOUN' as const, source })),
        skipDuplicates: true,
      });
      added += count;
    }
    return added;
  }
}

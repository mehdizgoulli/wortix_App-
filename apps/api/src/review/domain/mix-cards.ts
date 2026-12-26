interface WordCard {
  wordId: string;
  type: string;
}

/**
 * One card of a word shows what its other card asks. So each word comes once in the first round,
 * with changing question types, and its other cards come in a later round.
 */
export function mixCards<T extends WordCard>(cards: readonly T[]): T[] {
  const byWord = new Map<string, T[]>();
  for (const card of cards) byWord.set(card.wordId, [...(byWord.get(card.wordId) ?? []), card]);

  const rounds: T[][] = [];
  for (const [wordIndex, group] of [...byWord.values()].entries()) {
    const sorted = group.toSorted((a, b) => a.type.localeCompare(b.type));
    for (const [round] of sorted.entries()) {
      const card = sorted[(round + wordIndex) % sorted.length];
      if (card) (rounds[round] ??= []).push(card);
    }
  }
  return rounds.flat();
}

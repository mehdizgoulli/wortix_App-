export const NEW_WORDS_PER_DAY = 12;

/** With this many reviews waiting there are fewer new words, so they do not pile up. */
const MANY_REVIEWS = 40;
const TOO_MANY_REVIEWS = 80;

export function newWordGoal(dueReviews: number): number {
  if (dueReviews >= TOO_MANY_REVIEWS) return 0;
  return dueReviews >= MANY_REVIEWS ? NEW_WORDS_PER_DAY / 2 : NEW_WORDS_PER_DAY;
}

interface Candidate {
  confusableGroup: string | null;
}

/** Takes words in order. Words that are easily mixed up do not start on the same day. */
export function chooseNewWords<T extends Candidate>(
  candidates: readonly T[],
  startedToday: readonly Candidate[],
  count: number,
): T[] {
  const usedGroups = new Set(startedToday.map(({ confusableGroup }) => confusableGroup));
  const chosen: T[] = [];
  for (const word of candidates) {
    if (chosen.length >= count) break;
    if (word.confusableGroup !== null && usedGroups.has(word.confusableGroup)) continue;
    usedGroups.add(word.confusableGroup);
    chosen.push(word);
  }
  return chosen;
}

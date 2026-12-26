/** A word comes back after a few others, so the learner has to remember it. */
const DISTANCE = 3;

/** Takes the first item away and puts what follows for the same word a few places later. */
export function advance<T>(queue: readonly T[], next: T | null): T[] {
  const rest = queue.slice(1);
  if (next === null) return rest;
  return [...rest.slice(0, DISTANCE), next, ...rest.slice(DISTANCE)];
}

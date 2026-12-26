const SETUP_STEPS = 5;

/** Both owner commands have the same number of steps. A repeated question keeps its number. */
export const setupStep = (step: number, question: string): string =>
  `Step ${String(step)} of ${String(SETUP_STEPS)}. ${question}`;

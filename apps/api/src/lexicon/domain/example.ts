export interface Example {
  before: string;
  /** The right answer for the gap. */
  gap: string;
  /** The basic form that the learner has to change, for example `ein`. */
  hint: string | null;
  after: string;
}

/** `Ich habe [einen~ein] Termin.`: the gap, and after `~` the hint. */
const PATTERN = /^([^[\]~]*)\[([^[\]~]+)(?:~([^[\]~]+))?\]([^[\]~]*)$/;

export function parseExample(text: string): Example | undefined {
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const [, before = '', gap = '', hint = null, after = ''] = match;
  return { before, gap, hint, after };
}

export const fullSentence = ({ before, gap, after }: Example): string => before + gap + after;

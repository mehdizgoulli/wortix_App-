import type { Noun } from '@wortix/contracts';

export const ARTICLE_COLORS = { der: 'text-der', die: 'text-die', das: 'text-das' } as const;

interface NounTextProps {
  noun: Noun;
  /** Underlined, because it shows the article. */
  ending?: string | undefined;
}

export function NounText({ noun: { article, word }, ending = '' }: NounTextProps) {
  const stem = ending ? word.slice(0, -ending.length) : word;
  return (
    <span className={`font-semibold ${ARTICLE_COLORS[article]}`}>
      {article} {stem}
      {ending && <span className="underline decoration-2 underline-offset-4">{ending}</span>}
    </span>
  );
}

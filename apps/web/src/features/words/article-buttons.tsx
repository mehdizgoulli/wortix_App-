'use client';

import { de } from '../../messages/de';
import { ARTICLE_COLORS } from './noun-text';
import { useKeys } from './use-keys';

const ARTICLES = ['der', 'die', 'das'] as const;

export function ArticleButtons({ onAnswer }: { onAnswer: (article: string) => void }) {
  useKeys(
    Object.fromEntries(
      ARTICLES.map((article, index) => [
        String(index + 1),
        () => {
          onAnswer(article);
        },
      ]),
    ),
  );

  return (
    <div role="group" aria-label={de.words.articles} className="flex flex-wrap gap-2">
      {ARTICLES.map((article, index) => (
        <button
          key={article}
          type="button"
          onClick={() => {
            onAnswer(article);
          }}
          className={`rounded-lg border-2 border-current bg-surface px-6 py-3 text-xl font-semibold ${ARTICLE_COLORS[article]}`}
        >
          {article}
          <span aria-hidden="true" className="ml-3 text-base font-normal text-ink-muted">
            {index + 1}
          </span>
        </button>
      ))}
    </div>
  );
}

'use client';

import ErrorPage from './error';
import './globals.css';

/** Replaces the whole document when the root layout itself fails. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="de">
      <body className="min-h-dvh bg-page text-lg text-ink">
        <main className="mx-auto max-w-4xl px-6">
          <ErrorPage reset={reset} />
        </main>
      </body>
    </html>
  );
}

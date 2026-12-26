import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { parseTheme, THEME_COOKIE } from '../features/theme/theme';
import { ThemeSwitch } from '../features/theme/theme-switch';
import { de } from '../messages/de';
import './globals.css';

export const metadata: Metadata = {
  title: { default: de.app.name, template: `%s · ${de.app.name}` },
  description: de.app.description,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { colorScheme: 'light dark' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html lang="de" data-theme={theme}>
      <body className="min-h-dvh bg-page text-lg text-ink">
        <a
          href="#inhalt"
          className="sr-only focus:not-sr-only focus:absolute focus:m-3 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
        >
          {de.app.skipToContent}
        </a>
        <header className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link href="/" className="text-xl font-semibold">
            {de.app.name}
          </Link>
          <ThemeSwitch initialTheme={theme} />
        </header>
        <main id="inhalt" tabIndex={-1} className="mx-auto max-w-4xl px-6 outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}

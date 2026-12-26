import type { ReactNode } from 'react';

interface MessagePageProps {
  title: string;
  children: ReactNode;
}

export function MessagePage({ title, children }: MessagePageProps) {
  return (
    <div className="flex flex-col items-start gap-4 py-16">
      <h1 className="text-3xl font-semibold text-balance">{title}</h1>
      {children}
    </div>
  );
}

export const actionClassName =
  'rounded-lg bg-accent px-5 py-3 font-medium text-on-accent hover:underline';

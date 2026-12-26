'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { actionClassName, MessagePage } from '../../components/ui/message-page';
import { de } from '../../messages/de';
import { focusOnMount, useKeys } from './use-keys';

interface SessionFrameProps {
  title: string;
  progress: string;
  children: ReactNode;
}

export function SessionFrame({ title, progress, children }: SessionFrameProps) {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const toggleHelp = () => {
    setIsHelpOpen((isOpen) => !isOpen);
  };
  useKeys({ '?': toggleHelp });

  return (
    <div className="flex flex-col gap-6 py-10">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <h1 className="mr-auto text-2xl font-semibold">{title}</h1>
        <p className="text-base text-ink-muted">{progress}</p>
        <button
          type="button"
          aria-expanded={isHelpOpen}
          onClick={toggleHelp}
          className="text-base underline"
        >
          {de.words.keys} (?)
        </button>
      </div>
      {isHelpOpen && (
        <dl className="grid w-fit grid-cols-[auto_auto] gap-x-5 rounded-lg border border-line bg-surface px-5 py-3 text-base">
          {de.words.keyHelp.map(([key, meaning]) => (
            <div key={key} className="contents">
              <dt className="font-semibold">{key}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </div>
  );
}

export function SessionEnd({ title, text }: { title: string; text: string }) {
  return (
    <MessagePage title={title}>
      <p role="status">{text}</p>
      <Link href="/" ref={focusOnMount} className={actionClassName}>
        {de.words.toStart}
      </Link>
    </MessagePage>
  );
}

'use client';

import { useEffect, useEffectEvent } from 'react';

/** There the keys already have a meaning of their own. */
const OWN_KEYS = 'input, textarea, select, button, a, summary';

/** Keys for the whole page. The names are those of `KeyboardEvent.key`. */
export function useKeys(actions: Readonly<Record<string, (() => void) | undefined>>): void {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest(OWN_KEYS)) return;
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}

/** As a `ref`: moves the focus to new content, so screen readers read it and the keys work. */
export const focusOnMount = (element: HTMLElement | null): void => {
  element?.focus();
};

import type { WordCard } from '@wortix/contracts';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WordDetails } from './word-details';

const WORD: WordCard = {
  id: '019b0000-0000-7000-8000-000000000001',
  noun: { article: 'der', word: 'Feierabend', plural: 'Feierabende' },
  isPluralRare: true,
  female: null,
  emoji: '🌆',
  definition: 'Die Arbeit ist für heute zu Ende.',
  example: 'Um fünf Uhr habe ich Feierabend.',
  phrase: 'Feierabend haben',
  endingHint: null,
};

class FakeUtterance {
  constructor(readonly text: string) {}
}

const installVoices = (...langs: string[]) => {
  const speech = Object.assign(new EventTarget(), {
    getVoices: () => voices,
    speak: vi.fn<(utterance: FakeUtterance) => void>(),
    cancel: vi.fn(),
  });
  const voices = langs.map((lang) => ({ lang, localService: true }));
  vi.stubGlobal('speechSynthesis', speech);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return speech;
};

const listenButton = () => screen.queryByRole('button', { name: /Anhören/ });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('WordDetails', () => {
  it('shows article, plural and phrase', () => {
    render(<WordDetails word={WORD} onReported={vi.fn()} />);

    expect(screen.getByText('der Feierabend')).toBeTruthy();
    expect(screen.getByText(/die Feierabende \(meist Singular\)/)).toBeTruthy();
    expect(screen.getByText('Feierabend haben', { exact: false })).toBeTruthy();
  });

  it('has no audio button without a German voice', () => {
    render(<WordDetails word={WORD} onReported={vi.fn()} />);
    expect(listenButton()).toBeNull();
    cleanup();

    installVoices('en-US', 'nl-NL');
    render(<WordDetails word={WORD} onReported={vi.fn()} />);
    expect(listenButton()).toBeNull();
  });

  it('reads the word aloud with the button and with the space bar', () => {
    const speech = installVoices('en-US', 'de-DE');
    render(<WordDetails word={WORD} onReported={vi.fn()} />);

    fireEvent.click(listenButton() ?? document.body);
    fireEvent.keyDown(document.body, { key: ' ' });

    expect(speech.speak.mock.calls.map(([{ text }]) => text)).toEqual([
      'der Feierabend. Um fünf Uhr habe ich Feierabend.',
      'der Feierabend. Um fünf Uhr habe ich Feierabend.',
    ]);
  });
});

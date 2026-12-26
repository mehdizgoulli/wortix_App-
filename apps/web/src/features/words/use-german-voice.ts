'use client';

import { useSyncExternalStore } from 'react';

const getSpeech = (): SpeechSynthesis | undefined =>
  'speechSynthesis' in window ? window.speechSynthesis : undefined;

/** Voices are loaded late in some browsers. */
function subscribe(onChange: () => void): () => void {
  const speech = getSpeech();
  speech?.addEventListener('voiceschanged', onChange);
  return () => {
    speech?.removeEventListener('voiceschanged', onChange);
  };
}

/** A voice on this computer comes first, because others send the text to a server. */
function findGermanVoice(): SpeechSynthesisVoice | undefined {
  const voices = (getSpeech()?.getVoices() ?? []).filter(({ lang }) => /^de\b|^de_/i.test(lang));
  return voices.find(({ localService }) => localService) ?? voices[0];
}

/** Undefined if this browser has no German voice. */
export function useGermanVoice(): ((text: string) => void) | undefined {
  const voice = useSyncExternalStore(subscribe, findGermanVoice, () => undefined);
  if (!voice) return undefined;
  return (text) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  };
}

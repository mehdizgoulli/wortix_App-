'use client';

import type { Noun, WordCard } from '@wortix/contracts';
import { de } from '../../messages/de';
import { NounText } from './noun-text';
import { ReportButton } from './report-button';
import { useGermanVoice } from './use-german-voice';
import { useKeys } from './use-keys';

const pluralText = ({ plural }: Noun): string => (plural ? `die ${plural}` : de.words.noPlural);

interface WordDetailsProps {
  word: WordCard;
  onReported: () => void;
}

/** Everything about a word. Only for words that are not asked at the moment. */
export function WordDetails({ word, onReported }: WordDetailsProps) {
  const { noun, female, endingHint } = word;
  const speak = useGermanVoice();
  const listen =
    speak &&
    (() => {
      speak(`${noun.article} ${noun.word}. ${word.example}`);
    });
  useKeys({ ' ': listen });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-4xl">
        <span aria-hidden="true">{word.emoji} </span>
        <NounText noun={noun} ending={endingHint?.isException ? undefined : endingHint?.ending} />
      </p>
      <p>
        {de.words.plural} {pluralText(noun)}
        {word.isPluralRare && ` (${de.words.rarePlural})`}
      </p>
      {female && (
        <p>
          {de.words.female} <NounText noun={female} />, {pluralText(female)}
        </p>
      )}
      <p>{word.definition}</p>
      <p>
        <span className="text-ink-muted">{de.words.example}</span> {word.example}
      </p>
      <p>
        <span className="text-ink-muted">{de.words.phrase}</span> {word.phrase}
      </p>
      {endingHint && (
        <p className="text-ink-muted">
          {(endingHint.isException ? de.words.endingException : de.words.endingRule)(
            endingHint.ending,
            endingHint.article,
          )}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-5 text-base">
        {listen && (
          <button type="button" onClick={listen} className="underline">
            🔊 {de.words.listen}
          </button>
        )}
        <ReportButton wordId={word.id} onReported={onReported} />
      </div>
    </div>
  );
}

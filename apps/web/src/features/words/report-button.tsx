'use client';

import { useState } from 'react';
import { ErrorText } from '../../components/ui/error-text';
import { postToApi } from '../../lib/api-client';
import { de } from '../../messages/de';
import { toSessionError } from './session-error';

interface ReportButtonProps {
  wordId: string;
  onReported: () => void;
}

export function ReportButton({ wordId, onReported }: ReportButtonProps) {
  const [isReported, setIsReported] = useState(false);
  const [error, setError] = useState<string>();

  const report = async () => {
    setError(undefined);
    try {
      await postToApi(`/vocabulary/words/${wordId}/reports`);
      setIsReported(true);
      onReported();
    } catch (failure) {
      setError(toSessionError(failure).text);
    }
  };

  return (
    <>
      {!isReported && (
        <button type="button" onClick={() => void report()} className="underline">
          {de.words.report}
        </button>
      )}
      <p role="status" className="empty:hidden">
        {isReported && de.words.reported}
      </p>
      <ErrorText>{error}</ErrorText>
    </>
  );
}

import type { Metadata } from 'next';
import { MessagePage } from '../../../components/ui/message-page';
import { de } from '../../../messages/de';

export const metadata: Metadata = { title: de.sources.title };

export default function SourcesPage() {
  return (
    <MessagePage title={de.sources.title}>
      <p>{de.sources.intro}</p>
      <p>
        {de.sources.data}:{' '}
        <a href="https://github.com/gambolputty/german-nouns" className="underline">
          german-nouns
        </a>{' '}
        {de.sources.authors}
      </p>
      <p>
        {de.sources.licence}:{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" className="underline">
          CC BY-SA 4.0
        </a>
      </p>
      <p className="text-ink-muted">{de.sources.changes}</p>
    </MessagePage>
  );
}

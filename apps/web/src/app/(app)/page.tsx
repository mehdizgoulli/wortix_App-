import { todaySchema } from '@wortix/contracts';
import Link from 'next/link';
import { actionClassName, MessagePage } from '../../components/ui/message-page';
import { getFromApi } from '../../lib/api-server';
import { de } from '../../messages/de';

export default async function HomePage() {
  const { dueReviews, tasks } = await getFromApi('/vocabulary/today', todaySchema);
  const hasReviews = dueReviews > 0;
  const hasWords = tasks.length > 0;

  return (
    <MessagePage title={de.home.title}>
      <p>{de.home.intro}</p>
      {hasReviews && (
        <Link href="/wiederholen" className={actionClassName}>
          {de.home.reviews(dueReviews)}
        </Link>
      )}
      {hasReviews && hasWords && <p className="text-ink-muted">{de.home.reviewsFirst}</p>}
      {hasWords && (
        <Link href="/lernen" className={hasReviews ? 'underline' : actionClassName}>
          {de.home.newWords(tasks.length)}
        </Link>
      )}
      {!hasReviews && !hasWords && <p>{de.home.done}</p>}
    </MessagePage>
  );
}

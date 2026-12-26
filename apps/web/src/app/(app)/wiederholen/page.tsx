import { dueReviewsSchema } from '@wortix/contracts';
import type { Metadata } from 'next';
import { ReviewSession } from '../../../features/words/review-session';
import { getFromApi } from '../../../lib/api-server';
import { de } from '../../../messages/de';

export const metadata: Metadata = { title: de.words.reviewTitle };

export default async function ReviewPage() {
  const { reviews } = await getFromApi('/reviews/due', dueReviewsSchema);
  return <ReviewSession reviews={reviews} />;
}

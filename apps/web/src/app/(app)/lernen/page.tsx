import { todaySchema } from '@wortix/contracts';
import type { Metadata } from 'next';
import { LearningSession } from '../../../features/words/learning-session';
import { getFromApi } from '../../../lib/api-server';
import { de } from '../../../messages/de';

export const metadata: Metadata = { title: de.words.learnTitle };

export default async function LearnPage() {
  const { tasks } = await getFromApi('/vocabulary/today', todaySchema);
  return <LearningSession tasks={tasks} />;
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { actionClassName, MessagePage } from '../components/ui/message-page';
import { de } from '../messages/de';

export const metadata: Metadata = { title: de.notFound.title };

export default function NotFound() {
  return (
    <MessagePage title={de.notFound.title}>
      <p>{de.notFound.text}</p>
      <Link href="/" className={actionClassName}>
        {de.notFound.action}
      </Link>
    </MessagePage>
  );
}

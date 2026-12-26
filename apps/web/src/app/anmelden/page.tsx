import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MessagePage } from '../../components/ui/message-page';
import { findCurrentUser } from '../../features/auth/current-user';
import { LoginForm } from '../../features/auth/login-form';
import { de } from '../../messages/de';

export const metadata: Metadata = { title: de.login.title };

export default async function LoginPage() {
  if (await findCurrentUser()) redirect('/');

  return (
    <MessagePage title={de.login.title}>
      <LoginForm />
    </MessagePage>
  );
}

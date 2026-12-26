import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { findCurrentUser } from '../../features/auth/current-user';
import { UserMenu } from '../../features/auth/user-menu';
import { de } from '../../messages/de';

/** Every page in this folder needs a login. The API checks it again for all data. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await findCurrentUser();
  if (!user) redirect('/anmelden');

  return (
    <>
      <UserMenu email={user.email} />
      {children}
      <footer className="border-t border-line py-4 text-base">
        <Link href="/quellen" className="underline">
          {de.sources.title}
        </Link>
      </footer>
    </>
  );
}

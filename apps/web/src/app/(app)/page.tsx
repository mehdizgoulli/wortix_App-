import { MessagePage } from '../../components/ui/message-page';
import { de } from '../../messages/de';

export default function HomePage() {
  return (
    <MessagePage title={de.home.title}>
      <p>{de.home.intro}</p>
      <p className="text-ink-muted">{de.home.empty}</p>
    </MessagePage>
  );
}

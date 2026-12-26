import { de } from '../../messages/de';

export default function Loading() {
  return (
    <p role="status" className="py-16 text-ink-muted">
      {de.loading}
    </p>
  );
}

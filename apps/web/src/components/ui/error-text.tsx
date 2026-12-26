/** Always in the page, so screen readers notice when a text appears. */
export function ErrorText({ children }: { children: string | undefined }) {
  return (
    <p role="alert" className="font-medium text-error empty:hidden">
      {children && `⚠ ${children}`}
    </p>
  );
}

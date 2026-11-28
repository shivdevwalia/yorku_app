export function EmptyState({
  title,
  children,
  actions,
}: {
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="empty" role="status">
      <svg viewBox="0 0 96 64" aria-hidden="true">
        <path d="M6 48 H40 L56 20 H74" fill="none" stroke="var(--border-strong)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
        <circle cx="80" cy="20" r="6" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="3" strokeDasharray="3 3" />
        <circle cx="6" cy="48" r="4" fill="var(--accent-bright)" />
      </svg>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {actions}
    </div>
  );
}

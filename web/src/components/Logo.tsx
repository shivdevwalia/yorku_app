export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="9" fill="var(--logo-bg)" />
      <path d="M8 23.5 H14.5 L19.5 11.5 H24" fill="none" stroke="var(--logo-line)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8" cy="23.5" r="3" fill="var(--logo-bg)" stroke="var(--logo-line)" strokeWidth="2.2" />
      <circle cx="24" cy="11.5" r="4.6" fill="var(--logo-line)" />
      <circle cx="24" cy="11.5" r="3" fill="var(--logo-dest)" />
    </svg>
  );
}

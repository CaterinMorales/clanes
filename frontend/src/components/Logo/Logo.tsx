interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 28, className }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Clanes"
    >
      <rect width="64" height="64" rx="14" fill="var(--color-bg)" />
      <g stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round">
        <line x1="14" y1="47" x2="50" y2="19" />
        <line x1="14" y1="19" x2="50" y2="47" />
      </g>
      <circle cx="32" cy="27" r="14" fill="var(--color-accent)" />
      <path
        d="M20 29 q12 15 24 0 v5 q0 4 -4 6 l-1 3 h-4 l-1 -3 h-4 l-1 3 h-4 l-1 -3 q-4 -2 -4 -6 z"
        fill="var(--color-accent)"
      />
      <circle cx="26" cy="26" r="3.4" fill="var(--color-bg)" />
      <circle cx="38" cy="26" r="3.4" fill="var(--color-bg)" />
      <path d="M31 31 q1 2.2 2 0 z" fill="var(--color-bg)" />
    </svg>
  );
}

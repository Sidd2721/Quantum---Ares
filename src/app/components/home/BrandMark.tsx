type BrandMarkProps = { size?: number; className?: string };

/** Scalable inline mark so the product identity is not dependent on a raster asset. */
export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="QUANTUM-ARES logo" focusable="false">
      <defs>
        <linearGradient id="qa-mark-gradient" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--qa-ion)" />
          <stop offset=".52" stopColor="var(--qa-primary)" />
          <stop offset="1" stopColor="var(--qa-secondary)" />
        </linearGradient>
      </defs>
      <path d="M32 3 59 18.5v27L32 61 5 45.5v-27L32 3Z" fill="var(--qa-primary-soft)" stroke="url(#qa-mark-gradient)" strokeWidth="2.5" />
      <path d="m32 11 19 11v20L32 53 13 42V22l19-11Z" fill="none" stroke="url(#qa-mark-gradient)" strokeWidth="1.5" opacity=".9" />
      <circle cx="32" cy="32" r="10" fill="var(--qa-void)" stroke="var(--qa-ion)" strokeWidth="2" />
      <circle cx="32" cy="32" r="4" fill="var(--qa-primary)" />
      <path d="M32 20c8 0 14 5 14 12s-6 12-14 12" fill="none" stroke="var(--qa-primary)" strokeWidth="2" strokeLinecap="round" />
      <path d="m38 39 7 8" fill="none" stroke="var(--qa-ion)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

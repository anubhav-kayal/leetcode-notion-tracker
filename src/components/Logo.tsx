/**
 * LeetTrack mark: a notebook page with a checked line and a highlighter stroke.
 * Kept in sync with public/icons/icon.svg.
 */
const BRAND = { ink: '#14213d', highlight: '#ffe45c', paper: '#ffffff' }
const THEMED = { ink: 'rgb(var(--ink))', highlight: 'rgb(var(--highlight))', paper: 'rgb(var(--paper))' }

/** `brand` keeps the light-theme colors everywhere (exported images, icons). */
export function Logo({ size = 28, brand = false }: { size?: number; brand?: boolean }) {
  const c = brand ? BRAND : THEMED
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill={c.ink} />
      <rect x="7" y="17" width="18" height="6" rx="1.5" fill={c.highlight} transform="rotate(-4 16 20)" />
      <path d="M9 11.5l3 3 6-6.5" fill="none" stroke={c.paper} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.5 11.5H24" stroke={c.paper} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

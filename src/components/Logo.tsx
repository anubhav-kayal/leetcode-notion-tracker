/**
 * LeetTrack mark: a notebook page with a checked line and a highlighter stroke.
 * Kept in sync with public/icons/icon.svg.
 */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="rgb(var(--ink))" />
      <rect x="7" y="17" width="18" height="6" rx="1.5" fill="rgb(var(--highlight))" transform="rotate(-4 16 20)" />
      <path d="M9 11.5l3 3 6-6.5" fill="none" stroke="rgb(var(--paper))" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.5 11.5H24" stroke="rgb(var(--paper))" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <rect x="1.5" y="1.5" width="27" height="27" rx="7" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-sidebar-foreground/50" />
      <g className="text-sidebar-primary">
        <rect x="7" y="12.5" width="3.2" height="9" rx="1.4" fill="currentColor" />
        <rect x="13" y="8" width="3.2" height="13.5" rx="1.4" fill="currentColor" />
        <rect x="19" y="11" width="3.2" height="10.5" rx="1.4" fill="currentColor" />
      </g>
    </svg>
  )
}

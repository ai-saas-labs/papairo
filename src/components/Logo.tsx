/**
 * The Papairo wordmark: the name itself, with three gold sparks lifting off the final "o".
 * `size` is the font size in px. Use <Mark /> where only a square icon fits.
 */
export function Logo({ size = 28, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <span className={`logo ${onDark ? 'logo--dark' : ''}`} style={{ fontSize: size }} role="img" aria-label="Papairo">
      <span aria-hidden>Papair</span>
      <span className="logo-o" aria-hidden>
        o
        <Sparks className="logo-sparks" />
      </span>
    </span>
  )
}

function Sparks({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="#FFC83D" strokeWidth="3.4" strokeLinecap="round">
      <path d="M3 13 L5.6 3.4" />
      <path d="M8.5 15.5 L17.5 6.5" />
      <path d="M11 21 L20.6 18.4" />
    </svg>
  )
}

/** Square app icon: the sparking "o" on brand indigo. Same drawing as public/favicon.svg. */
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#4B32C3" />
      <circle cx="27" cy="38" r="12.5" fill="none" stroke="#fff" strokeWidth="8" />
      <g stroke="#FFC83D" strokeWidth="5" strokeLinecap="round">
        <path d="M37.5 17.5 L39.5 9.5" />
        <path d="M44 23 L51.5 15.5" />
        <path d="M48 30.5 L56 28.5" />
      </g>
    </svg>
  )
}

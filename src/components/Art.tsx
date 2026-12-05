/** Papairo paper-plane mark, in brand indigo and gold. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d="M4 26 L60 6 L30 34 Z" fill="#4B32C3" />
      <path d="M30 34 L60 6 L44 58 Z" fill="#FFC83D" />
      <path d="M30 34 L44 58 L34 40 Z" fill="#E0A800" />
    </svg>
  )
}

function Bulb() {
  return (
    <svg viewBox="0 0 160 200" className="art" aria-label="A light bulb">
      <defs>
        <radialGradient id="glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFF4C2" />
          <stop offset="60%" stopColor="#FFD75E" />
          <stop offset="100%" stopColor="#FFC83D" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="72" r="70" fill="#FFE9A3" opacity=".45" className="art-pulse" />
      <path d="M80 14c-31 0-54 24-54 53 0 21 12 33 22 44 6 7 9 13 9 20h46c0-7 3-13 9-20 10-11 22-23 22-44 0-29-23-53-54-53z" fill="url(#glow)" stroke="#E0A800" strokeWidth="3" />
      <path d="M66 131V96l14 12 14-12v35" fill="none" stroke="#C98F00" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="58" cy="52" rx="9" ry="16" fill="#fff" opacity=".7" transform="rotate(25 58 52)" />
      <rect x="56" y="131" width="48" height="12" rx="5" fill="#8C84B8" />
      <rect x="58" y="143" width="44" height="11" rx="5" fill="#A49DCB" />
      <rect x="60" y="154" width="40" height="11" rx="5" fill="#8C84B8" />
      <path d="M70 165h20l-4 12h-12z" fill="#15195C" />
    </svg>
  )
}

/** A cat with folded ears: it breaks the "pointy ears" rule. */
function FoldCat() {
  return (
    <svg viewBox="0 0 180 170" className="art" aria-label="A cat with folded ears">
      <ellipse cx="90" cy="152" rx="56" ry="8" fill="#E7E2FF" />
      <path d="M40 95c0-36 22-58 50-58s50 22 50 58c0 30-22 50-50 50s-50-20-50-50z" fill="#FFB98A" />
      <path d="M46 62c4-14 20-20 30-14-8 2-18 8-22 18z" fill="#F08F5A" />
      <path d="M134 62c-4-14-20-20-30-14 8 2 18 8 22 18z" fill="#F08F5A" />
      <path d="M82 40c4 8 12 8 16 0" stroke="#F08F5A" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="70" cy="92" rx="7" ry="9" fill="#15195C" />
      <ellipse cx="110" cy="92" rx="7" ry="9" fill="#15195C" />
      <circle cx="72" cy="89" r="2.4" fill="#fff" />
      <circle cx="112" cy="89" r="2.4" fill="#fff" />
      <path d="M85 106l5 5 5-5z" fill="#FF7F6E" />
      <path d="M90 111c-3 6-10 6-12 2M90 111c3 6 10 6 12 2" stroke="#15195C" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M58 108l-22-4M58 114l-22 4M122 108l22-4M122 114l22 4" stroke="#B57A55" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="62" cy="106" rx="7" ry="4" fill="#FF9C9C" opacity=".6" />
      <ellipse cx="118" cy="106" rx="7" ry="4" fill="#FF9C9C" opacity=".6" />
    </svg>
  )
}

const ART: Record<string, () => React.JSX.Element> = { bulb: Bulb, foldcat: FoldCat }

/** Renders a card's visual: a named illustration, or a big emoji. */
export function VisualView({ visual }: { visual: string }) {
  const Comp = ART[visual]
  if (Comp) return <div className="visual visual--art"><Comp /></div>
  return <div className="visual visual--emoji">{visual}</div>
}

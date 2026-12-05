import { useMemo } from 'react'

const COLORS = ['#4B32C3', '#FFC83D', '#FF7F6E', '#8E7CF0', '#FFE38A', '#5ED3B0']

/** Paper confetti: little folded squares and triangles that drift down. */
export function Confetti({ count = 60 }: { count?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 2.2 + Math.random() * 1.8,
        size: 7 + Math.random() * 9,
        color: COLORS[i % COLORS.length],
        tri: i % 3 === 0,
        drift: (Math.random() - 0.5) * 160,
        spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
      })),
    [count],
  )
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className={b.tri ? 'tri' : ''}
          style={
            {
              left: `${b.left}%`,
              width: b.size,
              height: b.size,
              background: b.tri ? 'transparent' : b.color,
              borderBottomColor: b.color,
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.dur}s`,
              '--drift': `${b.drift}px`,
              '--spin': `${b.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

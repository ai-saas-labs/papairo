import { useEffect, useRef } from 'react'
import { GRID } from './ml'

/**
 * Paints a 16×16 grid. "ink" shows what the model sees (0 to 1).
 * "weights" shows what it learned: indigo pixels vote for the class, coral pixels vote against it.
 */
export function PixelGrid({ values, size = 96, mode = 'ink', label }: { values: Float32Array | null; size?: number; mode?: 'ink' | 'weights'; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, GRID, GRID)
    if (!values) return
    let max = 0
    if (mode === 'weights') for (const v of values) max = Math.max(max, Math.abs(v))
    for (let i = 0; i < values.length; i++) {
      const v = values[i]
      if (mode === 'ink') ctx.fillStyle = `rgba(75, 50, 195, ${v})`
      else {
        const a = max ? Math.min(1, Math.abs(v) / max) : 0
        ctx.fillStyle = v >= 0 ? `rgba(75, 50, 195, ${a})` : `rgba(255, 127, 110, ${a})`
      }
      ctx.fillRect(i % GRID, Math.floor(i / GRID), 1, 1)
    }
  }, [values, mode])
  return <canvas ref={ref} width={GRID} height={GRID} className="pixel-grid" style={{ width: size, height: size }} role="img" aria-label={label ?? 'A 16 by 16 grid of numbers'} />
}

/** A tiny line chart, for a loss or error that should fall. */
export function LineChart({ values, height = 90, label, max: fixedMax }: { values: number[]; height?: number; label: string; max?: number }) {
  const W = 300
  const H = height
  const max = fixedMax ?? Math.max(1e-6, ...values)
  const pts = values.map((v, i) => `${values.length < 2 ? 0 : (i / (values.length - 1)) * W},${H - Math.min(1, v / max) * (H - 6) - 3}`)
  return (
    <figure className="line-chart">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
        <line x1="0" y1={H - 1} x2={W} y2={H - 1} className="line-chart-axis" />
        {values.length > 1 && <polyline points={pts.join(' ')} className="line-chart-line" />}
        {values.length > 0 && <circle cx={pts[pts.length - 1].split(',')[0]} cy={pts[pts.length - 1].split(',')[1]} r="5" className="line-chart-dot" />}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/** Labelled probability bars. */
export function Bars({ items, highlight }: { items: { label: string; p: number; key?: string | number }[]; highlight?: number }) {
  return (
    <ul className="pbars">
      {items.map((it, i) => (
        <li key={it.key ?? it.label} className={`pbar ${highlight === i ? 'pbar--hit' : ''}`}>
          <span className="pbar-label">{it.label}</span>
          <span className="pbar-track">
            <span className="pbar-fill" style={{ width: `${Math.max(1, it.p * 100)}%` }} />
          </span>
          <span className="pbar-p">{fmtPct(it.p)}</span>
        </li>
      ))}
    </ul>
  )
}

export const fmtPct = (p: number) => (p >= 0.995 ? '100%' : p < 0.001 ? '<0.1%' : p < 0.1 ? `${(p * 100).toFixed(1)}%` : `${Math.round(p * 100)}%`)

/** A range slider in the Papairo knob style (gold thumb, filled track). */
export function Range(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { min: number; max: number; value: number }) {
  const pct = ((props.value - props.min) / (props.max - props.min)) * 100
  return <input type="range" {...props} style={{ '--pct': `${pct}%` } as React.CSSProperties} />
}

/** A range slider in the Papairo knob style (gold thumb, filled track). */
export function Range(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { min: number; max: number; value: number }) {
  const pct = ((props.value - props.min) / (props.max - props.min)) * 100
  return <input type="range" {...props} style={{ '--pct': `${pct}%` } as React.CSSProperties} />
}

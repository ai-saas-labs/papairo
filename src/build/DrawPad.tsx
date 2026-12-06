import { forwardRef, useImperativeHandle, useRef } from 'react'

export type DrawPadHandle = { clear: () => void; canvas: () => HTMLCanvasElement | null; hasInk: () => boolean }

const RES = 280

/** A square to draw in with a finger or mouse. */
export const DrawPad = forwardRef<DrawPadHandle, { onStroke?: () => void; hint?: string }>(function DrawPad({ onStroke, hint }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const ink = useRef(false)

  useImperativeHandle(ref, () => ({
    clear: () => {
      const c = canvas.current
      c?.getContext('2d')!.clearRect(0, 0, RES, RES)
      ink.current = false
      c?.parentElement?.classList.remove('drawpad--inked')
    },
    canvas: () => canvas.current,
    hasInk: () => ink.current,
  }))

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * RES, y: ((e.clientY - r.top) / r.height) * RES }
  }
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.strokeStyle = '#4b32c3'
    ctx.lineWidth = 16
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  return (
    <div className="drawpad">
      <canvas
        ref={canvas}
        width={RES}
        height={RES}
        aria-label="Drawing area"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drawing.current = true
          last.current = pos(e)
          line(last.current, last.current)
          ink.current = true
          e.currentTarget.parentElement?.classList.add('drawpad--inked')
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const p = pos(e)
          line(last.current!, p)
          last.current = p
        }}
        onPointerUp={() => {
          if (!drawing.current) return
          drawing.current = false
          onStroke?.()
        }}
        onPointerCancel={() => (drawing.current = false)}
      />
      {hint && <span className="drawpad-hint">{hint}</span>}
    </div>
  )
})

/** Small, real models for the live cards. Everything runs on the device; nothing is faked. */

// ---------- Doodles: learn shapes from the learner's own drawings (nearest neighbour) ----------

export type Stroke = { x: number; y: number }[]
export const GRID = 24

/** Turn a drawing into 24 × 24 numbers: crop to the ink, scale it to fit, and read how dark each square is. */
export function rasterize(strokes: Stroke[]): Float32Array | null {
  const pts = strokes.flat()
  if (pts.length < 2) return null
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  const size = Math.max(maxX - minX, maxY - minY, 1)
  const pad = 3
  const scale = (GRID - pad * 2) / size
  const offX = pad + ((GRID - pad * 2) - (maxX - minX) * scale) / 2
  const offY = pad + ((GRID - pad * 2) - (maxY - minY) * scale) / 2
  const c = document.createElement('canvas')
  c.width = c.height = GRID
  const g = c.getContext('2d')
  if (!g) return null
  g.lineCap = g.lineJoin = 'round'
  g.lineWidth = 2.6
  g.strokeStyle = '#000'
  for (const s of strokes) {
    g.beginPath()
    s.forEach((p, i) => {
      const x = offX + (p.x - minX) * scale
      const y = offY + (p.y - minY) * scale
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    })
    if (s.length === 1) g.lineTo(offX + (s[0].x - minX) * scale + 0.1, offY + (s[0].y - minY) * scale)
    g.stroke()
  }
  const data = g.getImageData(0, 0, GRID, GRID).data
  const v = new Float32Array(GRID * GRID)
  for (let i = 0; i < v.length; i++) v[i] = data[i * 4 + 3] / 255
  return v
}

const dist = (a: Float32Array, b: Float32Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2
  return Math.sqrt(s)
}

/** Which class is the drawing closest to? Returns the class index and how sure the model is (50 to 99). */
export function nearest(examples: Float32Array[][], x: Float32Array) {
  const best = examples.map((ex) => Math.min(...ex.map((e) => dist(e, x))))
  const pick = best[0] <= best[1] ? 0 : 1
  const sure = Math.round((best[1 - pick] / (best[0] + best[1] || 1)) * 100)
  return { pick, sure: Math.max(50, Math.min(99, sure)) }
}

// ---------- Fruit sorter: a real model trained step by step (logistic regression) ----------

export type Fruit = { x: number; y: number; label: 0 | 1 }

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

/** Apples (label 0) are redder and rounder; lemons (label 1) are yellower and longer. x = how red, y = how long. */
export function fruits(n: number, seed: number): Fruit[] {
  const r = rng(seed)
  const gauss = () => (r() + r() + r() - 1.5) * 0.9
  const clamp = (v: number) => Math.max(0.06, Math.min(0.94, v))
  return Array.from({ length: n }, (_, i) => {
    const label = (i % 2) as 0 | 1
    return label === 0
      ? { x: clamp(0.7 + gauss() * 0.3), y: clamp(0.32 + gauss() * 0.3), label }
      : { x: clamp(0.32 + gauss() * 0.3), y: clamp(0.68 + gauss() * 0.3), label }
  })
}

export type Weights = { a: number; b: number; c: number }
/** Papi starts with a bad guess: a line that sorts about half the fruit wrong. */
export const START: Weights = { a: 1.2, b: 0.6, c: 0.6 }

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
/** The model's chance (0 to 1) that a fruit is a lemon. */
export const predict = (w: Weights, f: { x: number; y: number }) => sigmoid(w.a * (f.x - 0.5) * 8 + w.b * (f.y - 0.5) * 8 + w.c * 4)

export const accuracy = (w: Weights, data: Fruit[]) =>
  Math.round((data.filter((f) => (predict(w, f) >= 0.5 ? 1 : 0) === f.label).length / data.length) * 100)

/** One training round: look at every fruit, see how wrong the guess was, and nudge the three knobs a little. */
export function trainRound(w: Weights, data: Fruit[], steps = 4, rate = 0.12): Weights {
  let { a, b, c } = w
  for (let s = 0; s < steps; s++) {
    let ga = 0, gb = 0, gc = 0
    for (const f of data) {
      const err = predict({ a, b, c }, f) - f.label
      ga += err * (f.x - 0.5) * 8
      gb += err * (f.y - 0.5) * 8
      gc += err * 4
    }
    a -= (rate * ga) / data.length
    b -= (rate * gb) / data.length
    c -= (rate * gc) / data.length
  }
  return { a, b, c }
}

/**
 * The tiny bits of real machine learning used by the on-device labs. No libraries: every number is visible.
 */

export const GRID = 16

/**
 * Turns a drawing into what the model sees: a 16×16 grid of numbers from 0 (blank) to 1 (ink).
 * Like MNIST: crop to the ink, keep the shape's proportions, centre it, then shrink.
 */
export function toGrid(canvas: HTMLCanvasElement): Float32Array | null {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  const data = ctx.getImageData(0, 0, w, h).data
  let minX = w, minY = h, maxX = -1, maxY = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
  if (maxX < 0) return null
  const side = Math.max(maxX - minX, maxY - minY) * 1.2 + 8
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const small = document.createElement('canvas')
  small.width = small.height = GRID
  const sctx = small.getContext('2d')!
  sctx.imageSmoothingEnabled = true
  sctx.imageSmoothingQuality = 'high'
  sctx.drawImage(canvas, cx - side / 2, cy - side / 2, side, side, 0, 0, GRID, GRID)
  const px = sctx.getImageData(0, 0, GRID, GRID).data
  const out = new Float32Array(GRID * GRID)
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, (px[i * 4 + 3] / 255) * 1.6)
  return out
}

/** Softmax regression: one weight per pixel per class. Small enough to watch every weight. */
export class Classifier {
  W: Float32Array[]
  b: Float32Array
  constructor(public classes: number, public inputs = GRID * GRID) {
    this.W = Array.from({ length: classes }, () => new Float32Array(inputs))
    this.b = new Float32Array(classes)
  }

  probs(x: Float32Array): number[] {
    const z = this.W.map((w, k) => {
      let s = this.b[k]
      for (let i = 0; i < x.length; i++) s += w[i] * x[i]
      return s
    })
    return softmax(z)
  }

  /** One pass over all the examples (full-batch gradient descent). Returns the average loss before the update. */
  epoch(xs: Float32Array[], ys: number[], lr = 0.6, l2 = 0.002): number {
    const K = this.classes
    const gW = Array.from({ length: K }, () => new Float32Array(this.inputs))
    const gb = new Float32Array(K)
    let loss = 0
    xs.forEach((x, n) => {
      const p = this.probs(x)
      loss += -Math.log(Math.max(p[ys[n]], 1e-9))
      for (let k = 0; k < K; k++) {
        const err = p[k] - (k === ys[n] ? 1 : 0)
        gb[k] += err
        const g = gW[k]
        for (let i = 0; i < x.length; i++) g[i] += err * x[i]
      }
    })
    const m = xs.length || 1
    for (let k = 0; k < K; k++) {
      this.b[k] -= (lr * gb[k]) / m
      const w = this.W[k]
      for (let i = 0; i < w.length; i++) w[i] -= lr * (gW[k][i] / m + l2 * w[i])
    }
    return loss / m
  }

  accuracy(xs: Float32Array[], ys: number[]) {
    if (!xs.length) return 0
    const hits = xs.filter((x, n) => argmax(this.probs(x)) === ys[n]).length
    return hits / xs.length
  }
}

export function softmax(z: number[], temperature = 1): number[] {
  const t = Math.max(temperature, 1e-6)
  const m = Math.max(...z)
  const e = z.map((v) => Math.exp((v - m) / t))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}

export const argmax = (a: ArrayLike<number>) => {
  let best = 0
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i
  return best
}

/** Sample an index from a probability list. */
export function sample(p: number[]) {
  let r = Math.random()
  for (let i = 0; i < p.length; i++) {
    r -= p[i]
    if (r <= 0) return i
  }
  return p.length - 1
}

/**
 * Eyes and ears for the free labs. Everything here runs in the learner's browser: camera frames and
 * sound never leave the device.
 */
import { useEffect, useRef, useState } from 'react'
import type { Progress } from './local'

// ---------- Camera ----------

export type CamState = 'off' | 'asking' | 'on' | 'denied'

/** Starts the webcam on request and keeps a <video> ready to grab frames from. */
export function useCamera() {
  const video = useRef<HTMLVideoElement | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const [state, setState] = useState<CamState>('off')
  const start = async () => {
    setState('asking')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' }, audio: false })
      stream.current = s
      if (video.current) {
        video.current.srcObject = s
        await video.current.play().catch(() => {})
      }
      setState('on')
    } catch {
      setState('denied')
    }
  }
  // Re-attach the stream when the <video> remounts (each lab step renders a fresh one).
  const attach = (el: HTMLVideoElement | null) => {
    video.current = el
    if (el && stream.current && el.srcObject !== stream.current) {
      el.srcObject = stream.current
      el.play().catch(() => {})
    }
  }
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), [])
  return { attach, video, state, start }
}

/** Copies the middle square of the video (or an image) into a 224×224 canvas, mirrored like a selfie. */
export function grab(src: HTMLVideoElement | HTMLImageElement, mirror = true): HTMLCanvasElement | null {
  const w = src instanceof HTMLVideoElement ? src.videoWidth : src.naturalWidth
  const h = src instanceof HTMLVideoElement ? src.videoHeight : src.naturalHeight
  if (!w || !h) return null
  const c = document.createElement('canvas')
  c.width = c.height = 224
  const ctx = c.getContext('2d')!
  const side = Math.min(w, h)
  if (mirror) {
    ctx.translate(224, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 224, 224)
  return c
}

// ---------- A real image model: MobileViT, trained on 1,000 kinds of everyday things ----------

export const VISION_ID = 'Xenova/mobilevit-small'
const lib = () => import('@huggingface/transformers')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let visionP: Promise<any> | null = null
export function loadVision(onProgress?: (p: Progress) => void) {
  if (testVision()) return Promise.resolve(null)
  visionP ??= (async () => {
    const t = await lib()
    const files = new Map<string, { loaded: number; total: number }>()
    const progress_callback = (e: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (!onProgress || !e.file) return
      if (e.status === 'progress' && e.total) files.set(e.file, { loaded: e.loaded ?? 0, total: e.total })
      let loaded = 0
      let total = 0
      files.forEach((f) => {
        loaded += f.loaded
        total += f.total
      })
      onProgress({ loaded, total })
    }
    return t.pipeline('image-classification', VISION_ID, { dtype: 'q8', device: 'wasm', progress_callback })
  })()
  visionP.catch(() => (visionP = null))
  return visionP
}

/** Local development only: lets the browser tests stand in for the model, which cannot download there. */
const testVision = () => (import.meta.env.DEV ? (window as unknown as { __papairoVision?: unknown }).__papairoVision : undefined)

/** What the model "sees" in a picture: its 1,000 scores, used as a fingerprint for learning new things. */
export async function seeFeatures(canvas: HTMLCanvasElement): Promise<Float32Array> {
  const t = await lib()
  const pipe = await loadVision()
  const inputs = await pipe.processor(t.RawImage.fromCanvas(canvas))
  const { logits } = await pipe.model(inputs)
  return unit(Float32Array.from(logits.data as Float32Array))
}

/** A simple fingerprint with no model at all: the picture shrunk to 16×16 grey dots. Used if the download fails. */
export function pixelFeatures(canvas: HTMLCanvasElement): Float32Array {
  const c = document.createElement('canvas')
  c.width = c.height = 16
  const ctx = c.getContext('2d')!
  ctx.drawImage(canvas, 0, 0, 16, 16)
  const d = ctx.getImageData(0, 0, 16, 16).data
  const v = new Float32Array(256)
  let mean = 0
  for (let i = 0; i < 256; i++) {
    v[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3
    mean += v[i] / 256
  }
  for (let i = 0; i < 256; i++) v[i] -= mean
  return unit(v)
}

function unit(v: Float32Array) {
  let s = 0
  for (const x of v) s += x * x
  s = Math.sqrt(s) || 1
  for (let i = 0; i < v.length; i++) v[i] /= s
  return v
}

/**
 * The learner's own classifier: compares a new fingerprint with every example and lets the closest few vote.
 * Returns the share of votes for each label.
 */
export function vote<L extends string>(examples: { label: L; f: Float32Array }[], f: Float32Array, labels: L[], k = 5): Record<L, number> {
  const out = Object.fromEntries(labels.map((l) => [l, 0])) as Record<L, number>
  if (!examples.length) return out
  const near = examples
    .map((e) => {
      let d = 0
      for (let i = 0; i < f.length; i++) d += (e.f[i] - f[i]) ** 2
      return { label: e.label, d }
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.min(k, examples.length))
  near.forEach((n) => (out[n.label] += 1 / near.length))
  return out
}

// ---------- Microphone ----------

export type MicState = 'off' | 'asking' | 'on' | 'denied'

const BANDS = 16
const SLICES = 12
const FRAME_MS = 25
const CLIP_MS = 800

/** A recorded word: a small grid of loudness, time going across and pitch going up. */
export type Sound = { grid: number[][]; loud: number }

/** Listens to the microphone and turns sound into numbers. */
export function useMic() {
  const [state, setState] = useState<MicState>('off')
  const ctx = useRef<AudioContext | null>(null)
  const an = useRef<AnalyserNode | null>(null)
  const stream = useRef<MediaStream | null>(null)
  /** The last ~1.2 s of frames, each one a row of band loudness, for catching the start of a word. */
  const ring = useRef<{ t: number; bands: number[]; level: number }[]>([])
  const timer = useRef<number | null>(null)
  const floor = useRef(-80)

  const start = async () => {
    setState('asking')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      stream.current = s
      const ac = new AudioContext()
      const src = ac.createMediaStreamSource(s)
      const a = ac.createAnalyser()
      a.fftSize = 1024
      a.smoothingTimeConstant = 0.2
      src.connect(a)
      ctx.current = ac
      an.current = a
      const buf = new Float32Array(a.frequencyBinCount)
      const hzPerBin = ac.sampleRate / a.fftSize
      timer.current = window.setInterval(() => {
        a.getFloatFrequencyData(buf)
        const bands: number[] = []
        // Bands spaced like a piano, 120 Hz to 5 kHz: where speech lives.
        for (let b = 0; b < BANDS; b++) {
          const lo = 120 * Math.pow(5000 / 120, b / BANDS)
          const hi = 120 * Math.pow(5000 / 120, (b + 1) / BANDS)
          let s = 0
          let n = 0
          for (let i = Math.floor(lo / hzPerBin); i <= Math.ceil(hi / hzPerBin) && i < buf.length; i++) {
            s += Math.max(buf[i], -120)
            n++
          }
          bands.push(n ? s / n : -120)
        }
        const level = bands.reduce((x, y) => x + y, 0) / BANDS
        ring.current.push({ t: performance.now(), bands, level })
        if (ring.current.length > 1200 / FRAME_MS) ring.current.shift()
      }, FRAME_MS)
      // Learn how loud the room is when nobody speaks.
      await new Promise((r) => setTimeout(r, 600))
      floor.current = median(ring.current.map((f) => f.level))
      setState('on')
    } catch {
      setState('denied')
    }
  }

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current)
      stream.current?.getTracks().forEach((t) => t.stop())
      ctx.current?.close().catch(() => {})
    },
    [],
  )

  /** How loud it is right now, 0 (quiet room) to 1 (loud). */
  const level = () => {
    const f = ring.current.at(-1)
    return f ? Math.max(0, Math.min(1, (f.level - floor.current) / 25)) : 0
  }

  /** Records for a moment and returns the loudest part as a grid of numbers. */
  const record = async (ms = 1200): Promise<Sound | null> => {
    const t0 = performance.now()
    await new Promise((r) => setTimeout(r, ms))
    return toSound(ring.current.filter((f) => f.t >= t0))
  }

  /** Waits for someone to start speaking, then returns that word. Stops when `stop()` returns true. */
  const nextWord = async (stop: () => boolean): Promise<Sound | null> => {
    while (!stop()) {
      await new Promise((r) => setTimeout(r, FRAME_MS * 2))
      const f = ring.current.at(-1)
      if (f && f.level - floor.current > 12) {
        const t0 = f.t - 150
        await new Promise((r) => setTimeout(r, CLIP_MS))
        return toSound(ring.current.filter((x) => x.t >= t0))
      }
    }
    return null
  }

  function toSound(frames: { bands: number[]; level: number }[]): Sound | null {
    if (frames.length < 6) return null
    const need = Math.round(CLIP_MS / FRAME_MS)
    // Find the loudest stretch, so where the word starts in the recording does not matter.
    let best = 0
    let bestAt = 0
    for (let i = 0; i + Math.min(need, frames.length) <= frames.length; i++) {
      let s = 0
      for (let j = i; j < i + Math.min(need, frames.length); j++) s += frames[j].level
      if (s > best || i === 0) {
        best = s
        bestAt = i
      }
    }
    const win = frames.slice(bestAt, bestAt + need)
    const loud = Math.max(...win.map((f) => f.level)) - floor.current
    const grid: number[][] = []
    for (let s = 0; s < SLICES; s++) {
      const part = win.slice(Math.floor((s * win.length) / SLICES), Math.floor(((s + 1) * win.length) / SLICES))
      grid.push(Array.from({ length: BANDS }, (_, b) => (part.length ? part.reduce((x, f) => x + f.bands[b], 0) / part.length : -120)))
    }
    return { grid, loud }
  }

  return { state, start, record, nextWord, level }
}

function median(xs: number[]) {
  if (!xs.length) return -80
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

/** Turns a sound grid into one list of numbers, scaled so loud and quiet voices compare fairly. */
export function soundFeatures(s: Sound): Float32Array {
  const flat = s.grid.flat()
  const mean = flat.reduce((a, b) => a + b, 0) / flat.length
  const v = Float32Array.from(flat.map((x) => x - mean))
  return unit(v)
}

// ---------- Meaning: a small sentence-embedding model (MiniLM, 384 numbers per text) ----------

export const EMBED_ID = 'Xenova/all-MiniLM-L6-v2'

type FakeEmbed = (text: string) => Float32Array
const testEmbed = (): FakeEmbed | undefined => (import.meta.env.DEV ? (window as unknown as { __papairoEmbed?: FakeEmbed }).__papairoEmbed : undefined)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let embedP: Promise<any> | null = null
export function loadEmbedder(onProgress?: (p: Progress) => void) {
  if (testEmbed()) return Promise.resolve(null)
  embedP ??= (async () => {
    const t = await lib()
    const files = new Map<string, { loaded: number; total: number }>()
    const progress_callback = (e: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (!onProgress || !e.file) return
      if (e.status === 'progress' && e.total) files.set(e.file, { loaded: e.loaded ?? 0, total: e.total })
      let loaded = 0
      let total = 0
      files.forEach((f) => {
        loaded += f.loaded
        total += f.total
      })
      onProgress({ loaded, total })
    }
    return t.pipeline('feature-extraction', EMBED_ID, { dtype: 'q8', device: 'wasm', progress_callback })
  })()
  embedP.catch(() => (embedP = null))
  return embedP
}

const embedCache = new Map<string, Float32Array>()
/** A text's meaning as 384 numbers, scaled to length 1 so closeness is a simple dot product. */
export async function embed(text: string): Promise<Float32Array> {
  const key = text.trim().toLowerCase()
  const hit = embedCache.get(key)
  if (hit) return hit
  const fake = testEmbed()
  let v: Float32Array
  if (fake) v = unit(Float32Array.from(fake(key)))
  else {
    const pipe = await loadEmbedder()
    const out = await pipe(key, { pooling: 'mean', normalize: true })
    v = Float32Array.from(out.data as Float32Array)
  }
  embedCache.set(key, v)
  return v
}

export const cosine = (a: Float32Array, b: Float32Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

/** Squashes many 384-number lists down to 2 numbers each (the two directions they differ most), for a map. */
export function project2d(vs: Float32Array[]): [number, number][] {
  if (vs.length === 0) return []
  const dim = vs[0].length
  const mean = new Float32Array(dim)
  vs.forEach((v) => v.forEach((x, i) => (mean[i] += x / vs.length)))
  const X = vs.map((v) => v.map((x, i) => x - mean[i]))
  const comps: Float32Array[] = []
  for (let c = 0; c < 2; c++) {
    let w: Float32Array = new Float32Array(dim).map((_, i) => Math.sin(i * (c + 1.7)) + 0.01)
    for (let it = 0; it < 60; it++) {
      const nw = new Float32Array(dim)
      for (const x of X) {
        let d = 0
        for (let i = 0; i < dim; i++) d += x[i] * w[i]
        for (let i = 0; i < dim; i++) nw[i] += d * x[i]
      }
      for (const p of comps) {
        let d = 0
        for (let i = 0; i < dim; i++) d += nw[i] * p[i]
        for (let i = 0; i < dim; i++) nw[i] -= d * p[i]
      }
      w = unit(nw)
    }
    comps.push(w)
  }
  return X.map((x) => comps.map((p) => x.reduce((s, xi, i) => s + xi * p[i], 0)) as [number, number])
}

/**
 * Real open models that run inside the browser with Transformers.js (ONNX Runtime Web).
 * They download from the Hugging Face Hub once; the browser caches them after that.
 * Nothing the learner types leaves their device.
 */

/** A small but real language model (135 million parameters) and its own tokenizer. */
export const LM_ID = 'HuggingFaceTB/SmolLM2-135M-Instruct'
/** A small sentence-embedding model (384 numbers per text), the classic choice for semantic search. */
export const EMBED_ID = 'Xenova/all-MiniLM-L6-v2'

export type Progress = { loaded: number; total: number }
type ProgressEvent = { status: string; file?: string; loaded?: number; total?: number }

const lib = () => import('@huggingface/transformers')

/** Sums the download progress of every file a model needs. */
function tracker(onProgress?: (p: Progress) => void) {
  const files = new Map<string, { loaded: number; total: number }>()
  return (e: ProgressEvent) => {
    if (!onProgress || !e.file) return
    if (e.status === 'progress' && e.total) files.set(e.file, { loaded: e.loaded ?? 0, total: e.total })
    if (e.status === 'done' && files.has(e.file)) files.set(e.file, { ...files.get(e.file)!, loaded: files.get(e.file)!.total })
    let loaded = 0
    let total = 0
    files.forEach((f) => {
      loaded += f.loaded
      total += f.total
    })
    onProgress({ loaded, total })
  }
}

// ---------- Tokenizer + language model ----------

type Tok = Awaited<ReturnType<Awaited<ReturnType<typeof lib>>['AutoTokenizer']['from_pretrained']>>
let tokP: Promise<Tok> | null = null
export function loadTokenizer() {
  tokP ??= lib().then((t) => t.AutoTokenizer.from_pretrained(LM_ID))
  tokP.catch(() => (tokP = null))
  return tokP
}

export type Piece = { id: number; text: string }

export async function tokenize(text: string): Promise<Piece[]> {
  const tok = await loadTokenizer()
  const ids = tok.encode(text, { add_special_tokens: false }) as number[]
  return ids.map((id) => ({ id, text: tok.decode([id]) }))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let lmP: Promise<any> | null = null
export function loadLM(onProgress?: (p: Progress) => void) {
  lmP ??= (async () => {
    const t = await lib()
    const progress_callback = tracker(onProgress)
    try {
      return await t.AutoModelForCausalLM.from_pretrained(LM_ID, { dtype: 'q4', device: 'wasm', progress_callback })
    } catch {
      return await t.AutoModelForCausalLM.from_pretrained(LM_ID, { dtype: 'q8', device: 'wasm', progress_callback })
    }
  })()
  lmP.catch(() => (lmP = null))
  return lmP
}

/** The model's raw scores (logits) for every possible next token, one per word-piece in its vocabulary. */
export async function nextLogits(text: string): Promise<Float32Array> {
  const [tok, model] = await Promise.all([loadTokenizer(), loadLM()])
  const inputs = tok(text, { add_special_tokens: false })
  const out = await model(inputs)
  const logits = out.logits
  const [, len, vocab] = logits.dims as number[]
  return (logits.data as Float32Array).slice((len - 1) * vocab, len * vocab)
}

export async function decode(id: number) {
  return (await loadTokenizer()).decode([id])
}

/** Temperature applied to real logits. Returns the full distribution. */
export function distribution(logits: Float32Array, temperature: number): Float32Array {
  const t = Math.max(temperature, 1e-3)
  let max = -Infinity
  for (const v of logits) if (v > max) max = v
  const out = new Float32Array(logits.length)
  let sum = 0
  for (let i = 0; i < logits.length; i++) {
    out[i] = Math.exp((logits[i] - max) / t)
    sum += out[i]
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum
  return out
}

export function topK(p: Float32Array, k: number) {
  const idx: number[] = []
  for (let i = 0; i < p.length; i++) {
    if (idx.length < k) {
      idx.push(i)
      idx.sort((a, b) => p[b] - p[a])
    } else if (p[i] > p[idx[k - 1]]) {
      idx[k - 1] = i
      idx.sort((a, b) => p[b] - p[a])
    }
  }
  return idx
}

export function sampleFrom(p: Float32Array) {
  let r = Math.random()
  for (let i = 0; i < p.length; i++) {
    r -= p[i]
    if (r <= 0) return i
  }
  return topK(p, 1)[0]
}

// ---------- Embeddings ----------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let embP: Promise<any> | null = null
export function loadEmbedder(onProgress?: (p: Progress) => void) {
  embP ??= lib().then((t) => t.pipeline('feature-extraction', EMBED_ID, { dtype: 'q8', device: 'wasm', progress_callback: tracker(onProgress) }))
  embP.catch(() => (embP = null))
  return embP
}

export async function embed(text: string): Promise<Float32Array> {
  const pipe = await loadEmbedder()
  const out = await pipe(text, { pooling: 'mean', normalize: true })
  return Float32Array.from(out.data as Float32Array)
}

export const cosine = (a: Float32Array, b: Float32Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

export const mb = (bytes: number) => `${(bytes / 1e6).toFixed(bytes > 1e8 ? 0 : 1)} MB`

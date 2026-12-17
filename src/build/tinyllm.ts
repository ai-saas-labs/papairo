import type { Progress } from './local'

/**
 * A real, tiny language model that runs in the browser: SmolLM2 with 135 million numbers.
 * It is about 137 MB, downloaded once. We call it one step at a time, so the lab can show
 * every choice it makes: the next pieces it considers, with how likely each one is.
 */
export const TINY_ID = 'HuggingFaceTB/SmolLM2-135M-Instruct'
export const TINY_MB = 137

/** One possible next piece of text, and how likely the model thinks it is (0 to 1). */
export type Option = { id: number; piece: string; p: number }

/** DEV-only stand-in, because the model host is not reachable from the test sandbox. */
type FakeTiny = { next: (text: string) => { piece: string; logit: number }[] }
const testTiny = (): FakeTiny | undefined => (import.meta.env.DEV ? (window as unknown as { __papairoTiny?: FakeTiny }).__papairoTiny : undefined)

type Real = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tokenizer: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Tensor: any
}

let tinyP: Promise<Real | null> | null = null
export function loadTiny(onProgress?: (p: Progress) => void): Promise<Real | null> {
  if (testTiny()) return Promise.resolve(null)
  tinyP ??= (async () => {
    const t = await import('@huggingface/transformers')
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
    const [tokenizer, model] = await Promise.all([
      t.AutoTokenizer.from_pretrained(TINY_ID, { progress_callback }),
      t.AutoModelForCausalLM.from_pretrained(TINY_ID, { dtype: 'q8', device: 'wasm', progress_callback }),
    ])
    return { tokenizer, model, Tensor: t.Tensor }
  })()
  tinyP.catch(() => (tinyP = null))
  return tinyP
}

/** A text the model continues. `chat` wraps it as a question to the assistant. */
export type Context = { text: string; chat?: boolean }

const fakeIds = new Map<string, number>()
const fakeId = (piece: string) => {
  if (!fakeIds.has(piece)) fakeIds.set(piece, fakeIds.size + 1)
  return fakeIds.get(piece)!
}

/**
 * Runs the model once and returns its raw scores for the next piece (the "logits"),
 * already narrowed to the 40 best, so changing the creativity dial needs no new run.
 */
export async function nextScores(ctx: Context, written = ''): Promise<{ id: number; piece: string; logit: number }[]> {
  const fake = testTiny()
  if (fake) return fake.next(ctx.text + written).map((o) => ({ ...o, id: fakeId(o.piece) }))
  const r = await loadTiny()
  if (!r) return []
  const prompt = ctx.chat
    ? r.tokenizer.apply_chat_template([{ role: 'user', content: ctx.text }], { tokenize: false, add_generation_prompt: true }) + written
    : ctx.text + written
  const ids: number[] = r.tokenizer.encode(prompt, { add_special_tokens: false })
  const n = ids.length
  const input_ids = new r.Tensor('int64', BigInt64Array.from(ids.map((x) => BigInt(x))), [1, n])
  const attention_mask = new r.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n])
  const out = await r.model({ input_ids, attention_mask })
  const V = out.logits.dims[2] as number
  const last = (out.logits.data as Float32Array).subarray((n - 1) * V, n * V)
  const top: { id: number; logit: number }[] = []
  for (let i = 0; i < V; i++) {
    const l = last[i]
    if (top.length < 40) {
      top.push({ id: i, logit: l })
      if (top.length === 40) top.sort((a, b) => b.logit - a.logit)
    } else if (l > top[39].logit) {
      top[39] = { id: i, logit: l }
      top.sort((a, b) => b.logit - a.logit)
    }
  }
  top.sort((a, b) => b.logit - a.logit)
  return top.map((o) => ({ ...o, piece: r.tokenizer.decode([o.id], { skip_special_tokens: false }) as string }))
}

/** Turns raw scores into chances, at a given creativity (temperature). Low = safe, high = wild. */
export function chances(scores: { id: number; piece: string; logit: number }[], temperature: number): Option[] {
  if (!scores.length) return []
  const t = Math.max(0.05, temperature)
  const m = Math.max(...scores.map((s) => s.logit))
  const e = scores.map((s) => Math.exp((s.logit - m) / t))
  const sum = e.reduce((a, b) => a + b, 0)
  return scores.map((s, i) => ({ id: s.id, piece: s.piece, p: e[i] / sum })).sort((a, b) => b.p - a.p)
}

/** Picks one option at random, weighted by its chance. */
export function sample(opts: Option[]): Option {
  let r = Math.random()
  for (const o of opts) {
    r -= o.p
    if (r <= 0) return o
  }
  return opts[0]
}

/** The model's end-of-answer marker. */
export const isEnd = (piece: string) => /<\|im_end\|>|<\|endoftext\|>/.test(piece)

/** Shows a piece the way a person reads it: spaces made visible, line breaks as ↵. */
export const showPiece = (piece: string) => (piece === '\n' ? '↵' : piece.trim() === '' ? '␣' : piece.trim())

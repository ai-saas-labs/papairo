/**
 * A real tokenizer, running in the browser: o200k_base, the one GPT-4o uses. Every AI company has its own
 * tokenizer (Claude's is not public), but they all cut text the same way, so the counts are close.
 * The word list (about 2 MB) loads the first time a lab needs it.
 */
import type { Tiktoken } from 'js-tiktoken/lite'

let encP: Promise<Tiktoken> | null = null
export function loadTokenizer() {
  encP ??= Promise.all([import('js-tiktoken/lite'), import('js-tiktoken/ranks/o200k_base')]).then(([{ Tiktoken }, ranks]) => new Tiktoken(ranks.default))
  encP.catch(() => (encP = null))
  return encP
}

/** A piece of text as the AI reads it. `n` is more than 1 when one letter needs several tokens (like many Hindi letters or emoji). */
export type Piece = { text: string; n: number }

export function pieces(enc: Tiktoken, text: string): Piece[] {
  const ids = enc.encode(text)
  const out: Piece[] = []
  let buf: number[] = []
  for (const id of ids) {
    buf.push(id)
    const t = enc.decode(buf)
    if (t.includes('\uFFFD') && buf.length < 6) continue
    out.push({ text: t, n: buf.length })
    buf = []
  }
  if (buf.length) out.push({ text: enc.decode(buf), n: buf.length })
  return out
}

export const count = (enc: Tiktoken, text: string) => enc.encode(text).length

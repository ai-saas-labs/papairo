/**
 * The tiny, fully visible model behind Lab 1: a word-counting classifier (naive Bayes).
 * It keeps one tally per word: how many spam messages it was in, and how many friend messages.
 * To judge a new message it adds up the clues from every word it knows.
 */

export type Label = 'spam' | 'friend'
export type Example = { text: string; label: Label }
export type Tally = { spam: number; friend: number }
export type Notebook = { words: Record<string, Tally>; spam: number; friend: number }

/** Tiny words that say nothing about spam, skipped just like real text classifiers do. */
const SKIP = new Set(
  "a an the to at is are am was you your i i'm im for and of in on it me my we be this that can do with from so if or s".split(' '),
)

export type Piece = { raw: string; word: string | null }

/** Splits a message into the pieces shown on screen. `word` is the clean word the model reads, or null if it is skipped. */
export function pieces(text: string): Piece[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      const w = raw
        .toLowerCase()
        .replace(/[’']s\b/g, '')
        .replace(/[^a-z0-9’']/g, '')
        .replace(/^[’']+|[’']+$/g, '')
      return { raw, word: w && !SKIP.has(w) ? w : null }
    })
}

export const wordsOf = (text: string) => [...new Set(pieces(text).flatMap((p) => (p.word ? [p.word] : [])))]

/** "Training": count, for every word, how many spam and friend messages it appeared in. */
export function learn(examples: Example[]): Notebook {
  const nb: Notebook = { words: {}, spam: 0, friend: 0 }
  for (const ex of examples) {
    nb[ex.label]++
    for (const w of wordsOf(ex.text)) {
      nb.words[w] ??= { spam: 0, friend: 0 }
      nb.words[w][ex.label]++
    }
  }
  return nb
}

/** How strongly one word points to spam (above 0) or friend (below 0). The +1 on each side keeps a single sighting from being "certain". */
export function lean(nb: Notebook, word: string): number | null {
  const t = nb.words[word]
  if (!t) return null
  return Math.log((t.spam + 1) / (t.friend + 1))
}

export type Verdict = {
  /** Chance the message is spam, 0 to 1. */
  p: number
  /** The chance after reading each piece in turn, so the meter can move word by word. */
  trail: number[]
  /** How many words the model had a tally for. */
  known: number
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))

export function judge(nb: Notebook, text: string): Verdict {
  let score = 0
  let known = 0
  const seen = new Set<string>()
  const trail = pieces(text).map((p) => {
    if (p.word && !seen.has(p.word)) {
      seen.add(p.word)
      const l = lean(nb, p.word)
      if (l !== null) {
        score += l
        known++
      }
    }
    return sigmoid(score)
  })
  return { p: sigmoid(score), trail, known }
}

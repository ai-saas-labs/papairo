export type Pose =
  | 'happy'
  | 'excited'
  | 'curious'
  | 'thinking'
  | 'oops'
  | 'proud'
  | 'learning'
  | 'building'
  | 'investigating'
  | 'level-up'
  | 'graduation'

/** A big picture on a card: an emoji string, or the name of a built-in illustration. */
export type Visual = string

export type Card =
  | { type: 'talk'; pose?: Pose; text: string; sub?: string; visual?: Visual }
  | {
      type: 'choice'
      prompt: string
      visual?: Visual
      options: { label: string; emoji?: string; correct?: boolean; feedback: string }[]
    }
  | { type: 'reveal'; title: string; items: { emoji: string; text: string }[]; outro?: string }
  | { type: 'insight'; tag: string; title: string; text: string; emoji: string }
  | {
      type: 'multi'
      prompt: string
      options: { label: string; emoji: string; correct: boolean }[]
      feedback: string
    }
  | {
      type: 'sort'
      prompt: string
      buckets: { id: string; label: string; emoji: string }[]
      items: { label: string; emoji: string; bucket: string; why: string }[]
    }
  | { type: 'order'; prompt: string; items: { label: string; emoji: string }[]; feedback: string }
  | {
      type: 'train'
      prompt: string
      steps: { accuracy: number; note: string }[]
      done: string
    }
  | {
      type: 'tryModel'
      prompt: string
      inputs: { emoji: string; label: string; guess: string; confidence: number; note: string }[]
    }
  | { type: 'recap'; title: string; points: string[] }

export type Episode = {
  id: string
  number: number
  title: string
  tagline: string
  emoji: string
  minutes: number
  /** What Papi unlocks when you finish this episode. */
  reward: { title: string; pose: Pose; line: string }
  cards: Card[]
}

export type Part = {
  id: string
  number: number
  title: string
  level: string
  episodes: Episode[]
}

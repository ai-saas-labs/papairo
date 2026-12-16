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
  | {
      type: 'insight'
      tag: string
      title: string
      text: string
      emoji: string
      /** The expert word this card explains, if any. It names the entry in the AI glossary page. */
      term?: string
    }
  | {
      type: 'multi'
      prompt: string
      options: { label: string; emoji: string; correct: boolean }[]
      feedback: string
      /** Shown after a wrong check. */
      hint?: string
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
      /** What the bar measures (default "Accuracy") and the tap button's label (default "🏋️ Train round"). */
      meter?: string
      button?: string
    }
  | {
      type: 'tryModel'
      prompt: string
      inputs: { emoji: string; label: string; guess: string; confidence: number; note: string }[]
    }
  | {
      /** A knob to drag. Each zone of the range shows a different result. */
      type: 'slider'
      prompt: string
      label: string
      min: number
      max: number
      start: number
      unit?: string
      zones: { upTo: number; emoji: string; title: string; text: string }[]
      /** If set, the learner must land the knob in this range. Otherwise they explore every zone. */
      target?: { min: number; max: number }
      done: string
    }
  | {
      /** Tap a sentence to watch it break into tokens. */
      type: 'tokens'
      prompt: string
      samples: { text: string; tokens: string[]; note: string }[]
    }
  | {
      /** Be the LLM: pick the most likely next word, one word at a time. */
      type: 'predict'
      prompt: string
      start: string
      steps: { options: { word: string; p: number }[] }[]
      done: string
    }
  | { type: 'match'; prompt: string; pairs: { a: string; b: string }[]; feedback: string }
  | {
      /** A pretend chat. Tap each variant to see how the AI answers. */
      type: 'chat'
      prompt: string
      turns: { label: string; user: string; context?: string; ai: string; note: string; good?: boolean }[]
    }
  | {
      /** A real tiny language model, trained in the browser. The learner builds a sentence from its live guesses. */
      type: 'liveWriter'
      prompt: string
      /** First words to pick from. The learner can also type any word. */
      starters: string[]
      /** Words to add before the card counts as done. */
      goal: number
      done: string
    }
  | {
      /** Draw examples of two shapes; a real model learns them and guesses new drawings. */
      type: 'doodle'
      prompt: string
      classes: [{ label: string; emoji: string }, { label: string; emoji: string }]
      /** Drawings to teach per shape. */
      perClass: number
      done: string
    }
  | {
      /** A real model learns to sort fruit, round by round; then an exam with new fruit, then bad data to break it. */
      type: 'liveTrain'
      prompt: string
      done: string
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
  /** The skill this episode leaves you with. Starts with a verb, so it reads after "You can now…". */
  canDo: string
  cards: Card[]
}

export type Part = {
  id: string
  number: number
  title: string
  emoji: string
  /** One line on what this part is about. */
  blurb: string
  /** Where finishing this part puts the learner: what they understand now, and what that lets them do in real life. */
  outcome: { stage: string; youCan: string[] }
  /** An optional deep dive: shown on the map, but the main path skips it. */
  optional?: boolean
  episodes: Episode[]
}

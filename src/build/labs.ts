import type { Pose } from '../content/types'

/** Where a lab's work actually happens. Shown on every lab card, so nothing feels like a trick. */
export type RunsOn = 'device' | 'download' | 'live'

export type LabMeta = {
  id: string
  number: number
  title: string
  emoji: string
  /** One line: what you do in it. */
  tagline: string
  /** The Learn part it puts into practice. */
  pairs: string
  runsOn: RunsOn
  pose: Pose
  /** What you walk away having built. Starts with a verb, reads after "You…". */
  built: string
  /** The words the learner owns after this lab, shown on the finish screen. */
  terms?: string[]
  /** About how long it takes. */
  minutes?: number
  /** Shown on the Build tab but not playable yet. */
  soon?: boolean
}

export const LABS: LabMeta[] = [
  {
    id: 'teach',
    number: 1,
    title: 'Teach a machine',
    emoji: '📬',
    tagline: 'Teach Papi to spot spam with your own examples. Then catch its mistake and fix it.',
    terms: ['Training data', 'Model', 'Prediction', 'Bias in data'],
    minutes: 4,
    pairs: 'Part 1 · What is AI?',
    runsOn: 'device',
    pose: 'learning',
    built: 'trained a spam filter from examples, found its blind spot, and fixed it with better data',
  },
  {
    id: 'knobs',
    number: 2,
    title: 'Tune the knobs',
    emoji: '🍕',
    tagline: 'Find pizza prices by turning two knobs. Then watch Papi learn to turn them alone.',
    terms: ['Weights', 'Training', 'Gradient descent', 'Learning rate'],
    minutes: 4,
    pairs: 'Part 2 · Inside the AI brain',
    runsOn: 'device',
    pose: 'building',
    built: 'tuned a model by hand, then watched it train itself: guess, check, nudge',
  },
  {
    id: 'tokens',
    number: 3,
    title: 'Tokens and temperature',
    emoji: '🎲',
    tagline: 'Chop your name into tokens, then write a story with a real language model, one token at a time.',
    terms: ['Token', 'Next-token prediction', 'Temperature'],
    minutes: 6,
    pairs: 'Part 3 · How ChatGPT-style AI works',
    runsOn: 'download',
    pose: 'curious',
    built: 'explored how a language model reads and writes, one token at a time',
  },
  {
    id: 'prompts',
    soon: true,
    number: 4,
    title: 'Prompt gym',
    emoji: '🏋️',
    tagline: 'A failing prompt you fix until the grader passes it.',
    pairs: 'Part 4 · Using AI well',
    runsOn: 'live',
    pose: 'thinking',
    built: 'turned failing prompts into ones that pass an automatic grader',
  },
  {
    id: 'notes',
    soon: true,
    number: 5,
    title: 'Chat with your notes',
    emoji: '📚',
    tagline: 'Paste a document and see chunks, retrieval, and answers with and without RAG.',
    pairs: 'Part 5 · AI with your own data',
    runsOn: 'download',
    pose: 'investigating',
    built: 'built a small RAG pipeline: chunks, embeddings, search and grounded answers',
  },
  {
    id: 'agent',
    soon: true,
    number: 6,
    title: 'Build Papi a helper',
    emoji: '🤖',
    tagline: 'Give an agent tools, watch it think, act and observe, then try to trick it.',
    pairs: 'Part 6 · AI that takes action',
    runsOn: 'live',
    pose: 'excited',
    built: 'built a tool-using agent, approved its every move, and defended it from a trick',
  },
]

export const RUNS_ON: Record<RunsOn, { icon: string; label: string; long: string }> = {
  device: {
    icon: '💻',
    label: 'Runs on your device',
    long: 'Everything happens right here in your browser. Nothing is sent anywhere.',
  },
  download: {
    icon: '📦',
    label: 'Real model, downloads once',
    long: 'A real open model downloads to your browser once, then runs on your device.',
  },
  live: {
    icon: '⚡',
    label: 'Talks to a live AI model',
    long: 'Your prompts go to a real large language model, and you see exactly what is sent.',
  },
}

export const labById = (id: string) => LABS.find((l) => l.id === id)!

/** The labs anyone can play right now. */
export const OPEN_LABS = LABS.filter((l) => !l.soon)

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
  /** Shown on the Build tab but not playable yet. */
  soon?: boolean
}

export const LABS: LabMeta[] = [
  {
    id: 'teach',
    number: 1,
    title: 'Teach a machine',
    emoji: '✏️',
    tagline: 'Draw examples, train a tiny classifier, then break it with bad data.',
    pairs: 'Part 1 · What is AI?',
    runsOn: 'device',
    pose: 'learning',
    built: 'trained an image classifier from your own drawings, and broke it on purpose',
  },
  {
    id: 'knobs',
    number: 2,
    title: 'Tune the knobs',
    emoji: '🎛️',
    tagline: 'Drag the weights by hand, then press train and watch the error fall.',
    pairs: 'Part 2 · Inside the AI brain',
    runsOn: 'device',
    pose: 'building',
    built: 'fitted a model by hand, then beat yourself with gradient descent',
  },
  {
    id: 'tokens',
    number: 3,
    title: 'Token and temperature lab',
    emoji: '🎲',
    tagline: 'Your own text through a real tokenizer and a real language model.',
    pairs: 'Part 3 · How ChatGPT-style AI works',
    runsOn: 'download',
    pose: 'curious',
    built: 'wrote a sentence one token at a time with a real language model',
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

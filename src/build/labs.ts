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
  /** Shown before the lab starts, so the learner knows what to look for. Plain English, no jargon. */
  brief?: {
    /** The one question this lab answers. */
    question: string
    /** The idea to hold in mind while playing. */
    idea: string
    /** What the learner will do, in order. */
    steps: { emoji: string; text: string }[]
    /** The one thing to keep an eye on. */
    watch: string
  }
  /** About how long it takes. */
  minutes?: number
  /** Shown on the Build tab but not playable yet. */
  soon?: boolean
  /** The Learn episode it follows on the map: the lab is offered right after that episode. */
  after?: string
}

/**
 * Labs still in review: playable on every branch except main, so the live site keeps them as "coming soon"
 * until they are released. To release a lab, replace `soon: inReview` with nothing (delete the line).
 * Labs are built and reviewed on the master-section branch, then merged to main.
 */
const inReview = __GIT_BRANCH__ === 'main'

export const LABS: LabMeta[] = [
  {
    id: 'teach',
    number: 1,
    title: 'Teach a machine',
    emoji: '📬',
    tagline: 'Teach Papi to spot spam with your own examples. Then catch its mistake and fix it.',
    terms: ['Training data', 'Model', 'Prediction', 'Bias in data'],
    brief: {
      question: 'How can a machine learn something that nobody programmed into it?',
      idea: 'Normal software follows rules that a person wrote. AI is different. You show it examples with the right answer, and it finds the pattern by itself.',
      steps: [
        { emoji: '🏷️', text: 'Teach: label 8 messages as spam or friend' },
        { emoji: '🔍', text: 'Test: see how Papi judges messages it has never seen' },
        { emoji: '🩹', text: 'Fix: catch Papi’s mistake and repair it with better examples' },
      ],
      watch: 'Keep an eye on Papi’s notebook. Everything Papi knows comes from the examples you give it, and nothing else.',
    },
    minutes: 4,
    pairs: 'Part 1 · What is AI?',
    after: 'how-machines-learn',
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
    brief: {
      question: 'What is really inside an AI, and what does “training” change?',
      idea: 'Inside an AI there are only numbers, like knobs on a machine. When the knobs are set well, the answers come out right. Training is how the machine finds those settings by itself.',
      steps: [
        { emoji: '🎛️', text: 'Turn two knobs by hand until Papi’s pizza prices match the receipts' },
        { emoji: '🤖', text: 'Watch Papi turn the knobs alone: guess, check, nudge' },
        { emoji: '🦘', text: 'Try nudges that are too small and too big' },
      ],
      watch: 'Keep an eye on the knobs. When they move, the guesses move. Learning is nothing more than that.',
    },
    minutes: 4,
    pairs: 'Deep dive · Inside the AI brain',
    after: 'weights-parameters',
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
    brief: {
      question: 'How does a chatbot read your words and write its answer?',
      idea: 'A chatbot does not read whole words or plan whole sentences. It cuts text into small pieces called tokens, then guesses the next piece, one at a time.',
      steps: [
        { emoji: '✂️', text: 'Chop your own name into tokens' },
        { emoji: '🔮', text: 'Guess the next token, then pick tokens to write a story' },
        { emoji: '🌡️', text: 'Turn the temperature down and up, and see the writing change' },
      ],
      watch: 'Keep an eye on the chances. The model never “knows” the next word. It gives every option a chance and picks one.',
    },
    minutes: 6,
    pairs: 'Part 2 · How ChatGPT-style AI works',
    after: 'tokens',
    runsOn: 'download',
    pose: 'curious',
    built: 'explored how a language model reads and writes, one token at a time',
  },
  {
    id: 'prompts',
    soon: inReview,
    number: 4,
    title: 'Prompt gym',
    emoji: '🏋️',
    tagline: 'Fix Papi’s prompts until a real AI passes every test. Three jobs, three tricks.',
    terms: ['Test cases', 'Prompt engineering', 'Few-shot example', 'System prompt'],
    brief: {
      question: 'Why does the same AI give great answers to some people and useless ones to others?',
      idea: 'An AI can’t read your mind. It only sees your words, called the prompt. Say exactly what you want, show an example, and give it a role, and the answers change.',
      steps: [
        { emoji: '🧪', text: 'Run Papi’s vague prompt against 3 tests and watch it fail' },
        { emoji: '✍️', text: 'Fix it until a code grader passes every answer' },
        { emoji: '🎭', text: 'Two more jobs: show an example, then give the AI a role' },
      ],
      watch: 'Keep an eye on the red ✗ lines. Each one tells you exactly what to add to the prompt.',
    },
    minutes: 6,
    pairs: 'Part 3 · Using AI well',
    after: 'prompt-engineering',
    runsOn: 'live',
    pose: 'thinking',
    built: 'turned vague prompts into ones that pass a real AI grader, every time',
  },
  {
    id: 'notes',
    soon: true,
    number: 5,
    title: 'Chat with your notes',
    emoji: '📚',
    tagline: 'Paste a document and see chunks, retrieval, and answers with and without RAG.',
    pairs: 'Part 4 · AI with your own data',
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
    pairs: 'Part 5 · AI that takes action',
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

/** The playable lab offered right after this episode, if any. */
export const labAfter = (episodeId: string) => OPEN_LABS.find((l) => l.after === episodeId) ?? null

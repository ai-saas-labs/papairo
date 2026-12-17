import type { Pose } from '../content/types'
import { PRO_LOCKED } from '../release'

/** Where a lab's work actually happens. Shown on every lab card, so nothing feels like a trick. */
export type RunsOn = 'device' | 'download' | 'live'

/** Free labs run in the browser at no cost. Pro labs talk to a live AI model. */
export type Tier = 'free' | 'pro'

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
  tier: Tier
  pose: Pose
  /** What you walk away having built. Starts with a verb, reads after "You…". */
  built: string
  /** The words the learner owns after this lab, shown on the finish screen. */
  terms?: string[]
  /** Shown before the lab starts. Plain words, short. */
  brief?: {
    /** "You will learn…": the one thing this lab teaches, in a sentence. */
    learn: string
    /** What happens before you build anything: the problem you see with your own eyes. */
    before: string
    /** What you build with your own hands. */
    build: string
    /** What you try again afterwards, to see the difference you made. */
    after: string
  }
  /** For a free lab: the Pro lab that takes the same idea further with a live AI, shown at the end. */
  pro?: { lab: string; line: string }
  /** About how long it takes. */
  minutes?: number
  /** Shown on the Build tab but not playable yet. Every Pro lab is, while Pro is locked (see src/release.ts). */
  soon?: boolean
  /** The Learn episode it follows on the map: the lab is offered right after that episode. */
  after?: string
}

const ALL_LABS: LabMeta[] = [
  {
    id: 'camera',
    number: 1,
    title: 'Teach your camera',
    emoji: '📷',
    tagline: 'Teach your webcam to tell thumbs up from thumbs down, with your own examples.',
    terms: ['Training data', 'Training', 'Prediction', 'Varied examples'],
    brief: {
      learn: 'How an AI learns from examples, and why more varied examples make it smarter.',
      before: 'Papi looks through your camera and guesses at random. It knows nothing yet.',
      build: 'You show it thumbs up and thumbs down, then press Train.',
      after: 'It guesses right, live. Then you try the other hand and see what happens.',
    },
    minutes: 5,
    pairs: 'Part 1 · What is AI?',
    after: 'how-machines-learn',
    runsOn: 'download',
    tier: 'free',
    pose: 'learning',
    built: 'trained a real image model on your own examples, found where it failed, and fixed it with more variety',
    pro: { lab: 'chatbot', line: 'You taught an AI with examples. Next, teach a live AI with words: build your own chatbot.' },
  },
  {
    id: 'voice',
    number: 2,
    title: 'Teach it your voice',
    emoji: '🎙️',
    tagline: 'Record two words, then steer Papi in a tiny game with your voice.',
    terms: ['Sound as numbers', 'Features', 'Classifier'],
    brief: {
      learn: 'That sound turns into numbers, and an AI can learn the pattern of your words.',
      before: 'You say “go” to Papi. Nothing happens. It cannot hear words yet.',
      build: 'You record “go” and “stop” a few times each, and see each word as a picture of numbers.',
      after: 'You steer Papi in a little game, using only your voice.',
    },
    minutes: 4,
    pairs: 'Part 1 · What is AI?',
    after: 'what-is-a-model',
    runsOn: 'device',
    tier: 'free',
    pose: 'excited',
    built: 'taught a computer to recognise your own spoken words, and played a game with your voice',
    pro: { lab: 'tools', line: 'Give a live AI tools it can choose to use, like a clock and a menu, and watch it decide.' },
  },
  {
    id: 'nextword',
    number: 3,
    title: 'The next word game',
    emoji: '🔮',
    tagline: 'Play with a real tiny AI. Guess its next word, write a story with it, and turn its creativity dial.',
    terms: ['LLM', 'Next-token prediction', 'Temperature', 'Generative AI'],
    brief: {
      learn: 'How ChatGPT-style AI really writes: by guessing the next word, one piece at a time.',
      before: 'You guess the next word of a sentence. Then a real AI shows its top 5 guesses, with their chances.',
      build: 'You write a story with the AI, picking from its top 5 each time. Then you turn its creativity dial from safe to wild.',
      after: 'The AI answers a request like a chatbot. You tap any word to see what else it almost wrote.',
    },
    minutes: 5,
    pairs: 'Part 3 · How ChatGPT-style AI works',
    after: 'what-is-an-llm',
    runsOn: 'download',
    tier: 'free',
    pose: 'excited',
    built: 'wrote with a real language model, one word at a time, and turned its creativity dial',
    pro: { lab: 'madeup', line: 'Every word is a guess, so an AI can guess wrong. Catch a much bigger live AI making things up, and teach it to be honest.' },
  },
  {
    id: 'tokens',
    number: 4,
    title: 'The token meter',
    emoji: '🧩',
    tagline: 'See what an AI really reads, hunt for strange tokens, and find out what your words cost.',
    terms: ['Token', 'Tokenizer', 'Priced by tokens'],
    brief: {
      learn: 'That AI reads tokens, not words, and why every AI app is priced by the token.',
      before: 'You type a message and see it split into the pieces the AI really reads.',
      build: 'You hunt for strange tokens and compare the same message in four languages.',
      after: 'You see what a message costs for a million people a day, and cut the bill in half.',
    },
    minutes: 5,
    pairs: 'Part 3 · How ChatGPT-style AI works',
    after: 'tokens',
    runsOn: 'device',
    tier: 'free',
    pose: 'curious',
    built: 'saw text the way an AI reads it, and cut a prompt’s cost in half',
    pro: { lab: 'chatbot', line: 'Now write the instructions for a live AI, and build your own chatbot with them.' },
  },
  {
    id: 'wordmap',
    number: 5,
    title: 'The word map',
    emoji: '🗺️',
    tagline: 'Turn words into numbers, place them on a map of meaning, do word maths, and build a search that understands.',
    terms: ['Embedding', 'Similarity', 'Semantic search'],
    brief: {
      learn: 'How an AI turns words into numbers that hold their meaning. This is called an embedding.',
      before: 'You turn a word into 384 numbers, and measure how close two words are.',
      build: 'You drop your own words on a map of meaning, and do word maths: king − man + woman.',
      after: 'You build a food search that finds what you mean, even with no matching words.',
    },
    minutes: 6,
    pairs: 'Part 3 · How ChatGPT-style AI works',
    after: 'embeddings',
    runsOn: 'download',
    tier: 'free',
    pose: 'excited',
    built: 'turned words into numbers, mapped their meaning, and built a search that understands',
    pro: { lab: 'notes', line: 'Use search to make a live AI answer from your own notes, and point to the line it used.' },
  },
  {
    id: 'chatbot',
    number: 6,
    title: 'Build your own chatbot',
    emoji: '💬',
    tagline: 'Give a real AI a job, a name and rules. Then a tricky customer tests it.',
    terms: ['System prompt', 'Persona', 'Rules', 'Guardrails'],
    brief: {
      learn: 'What a system prompt is: the hidden instructions that decide how a chatbot behaves.',
      before: 'You chat with a plain AI. It answers anything, in any way, and knows nothing about your shop.',
      build: 'You give it a job, a name, a personality and rules.',
      after: 'You ask the same questions, and it stays in character. Then a tricky customer tries to break it.',
    },
    minutes: 7,
    pairs: 'Part 4 · Using AI well',
    after: 'prompt-engineering',
    runsOn: 'live',
    tier: 'pro',
    pose: 'building',
    built: 'built a chatbot with its own job, personality and rules, and defended it from a tricky customer',
  },
  {
    id: 'madeup',
    number: 7,
    title: 'Catch it making things up',
    emoji: '🕵️',
    tagline: 'Ask a live AI trick questions, catch its made-up answers, then teach it to be honest.',
    terms: ['Hallucination', 'Confidence is not truth', 'Honesty rules'],
    brief: {
      learn: 'What a hallucination is, and how the right instructions make an AI more honest.',
      before: 'You ask trick questions. The AI answers them confidently, and some answers are made up.',
      build: 'You write honesty rules, like “say I’m not sure”.',
      after: 'You ask the same trick questions again, and judge the new answers yourself.',
    },
    minutes: 6,
    pairs: 'Part 4 · Using AI well',
    after: 'hallucinations',
    runsOn: 'live',
    tier: 'pro',
    pose: 'investigating',
    built: 'caught a live AI making things up, and wrote rules that made it more honest',
  },
  {
    id: 'memory',
    number: 8,
    title: 'Make it remember',
    emoji: '🧠',
    tagline: 'Find out why a chatbot forgets you, then build it a memory.',
    terms: ['Context window', 'Memory', 'Stateless'],
    brief: {
      learn: 'Why an AI forgets everything between chats, and how apps give it a memory.',
      before: 'You tell the AI your name, start a new chat, and it has forgotten you.',
      build: 'You build a memory box and choose what goes in it.',
      after: 'You start a new chat, and now it remembers.',
    },
    minutes: 5,
    pairs: 'Part 5 · AI with your own data',
    after: 'why-ai-doesnt-know-your-data',
    runsOn: 'live',
    tier: 'pro',
    pose: 'thinking',
    built: 'gave a live AI a memory, and saw exactly what it reads every time',
  },
  {
    id: 'notes',
    number: 9,
    title: 'Ask my notes',
    emoji: '📚',
    tagline: 'Make a live AI answer from your own notes, and show the line it used.',
    terms: ['RAG', 'Chunks', 'Search', 'Grounded answer'],
    brief: {
      learn: 'How an AI answers from your own documents, and why that stops it from guessing.',
      before: 'You ask about a school letter the AI has never seen. It guesses.',
      build: 'You cut the letter into pieces, and build a search that finds the right piece.',
      after: 'You ask again. It answers from your notes and highlights the line it used.',
    },
    minutes: 6,
    pairs: 'Part 5 · AI with your own data',
    after: 'what-is-rag',
    runsOn: 'live',
    tier: 'pro',
    pose: 'investigating',
    built: 'built a small RAG app: pieces, search, and answers that point to their source',
  },
  {
    id: 'tools',
    number: 10,
    title: 'Give the AI tools',
    emoji: '🧰',
    tagline: 'Make your own tools, plug them into a live AI, and watch it decide to use them.',
    terms: ['Tool', 'Tool call', 'MCP', 'Tool description'],
    brief: {
      learn: 'What a tool is, what MCP is, and how an AI decides when to use a tool.',
      before: 'You ask about the time and your shop’s menu. The AI can’t know, so it says so or guesses.',
      build: 'You make two tools by filling in a tool card: a name, what it does, and what it gives back.',
      after: 'You ask the same questions. You watch the AI pick your tool, call it, and answer correctly.',
    },
    minutes: 7,
    pairs: 'Part 6 · AI that takes action',
    after: 'tool-use',
    runsOn: 'live',
    tier: 'pro',
    pose: 'building',
    built: 'built tools for a live AI, and watched it choose and call them on its own',
  },
  {
    id: 'agent',
    number: 11,
    title: 'Build a mini agent',
    emoji: '🤖',
    tagline: 'Give a live AI a goal and tools, then watch it think, act and check, step by step.',
    terms: ['Agent', 'Agent loop', 'Goal', 'Self-check'],
    brief: {
      learn: 'What an AI agent is: a loop of think, use a tool, check, and repeat until the job is done.',
      before: 'You ask a plain AI to plan a pizza party on a budget. It gives one guess and never checks it.',
      build: 'You give it a goal, pick its tools, and add a “check your work” rule.',
      after: 'You run it one step at a time, and watch it look things up, add the prices and fix its own plan.',
    },
    minutes: 7,
    pairs: 'Part 6 · AI that takes action',
    after: 'ai-agents',
    runsOn: 'live',
    tier: 'pro',
    pose: 'excited',
    built: 'built an agent that plans, uses tools and checks its own work',
  },
]

/** Every lab. Pro labs are shown but not playable while Pro is locked on the live site. */
export const LABS: LabMeta[] = ALL_LABS.map((l) => (PRO_LOCKED && l.tier === 'pro' ? { ...l, soon: true } : l))

export const RUNS_ON: Record<RunsOn, { icon: string; label: string; long: string }> = {
  device: {
    icon: '💻',
    label: 'Runs on your device',
    long: 'Everything happens right here in your browser. Nothing is sent anywhere.',
  },
  download: {
    icon: '📦',
    label: 'Real AI, runs in your browser',
    long: 'A small real AI model downloads to your browser once, then runs on your device. Nothing you show it leaves your device.',
  },
  live: {
    icon: '⚡',
    label: 'Live AI · Claude',
    long: 'You talk to a real, live AI model (Claude, by Anthropic). You see exactly what is sent to it.',
  },
}

export const labById = (id: string) => LABS.find((l) => l.id === id)!

/** The labs anyone can play right now. */
export const OPEN_LABS = LABS.filter((l) => !l.soon)

/** The playable lab offered right after this episode, if any. */
export const labAfter = (episodeId: string) => OPEN_LABS.find((l) => l.after === episodeId) ?? null

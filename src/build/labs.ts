import type { Pose } from '../content/types'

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
  /** About how long it takes. */
  minutes?: number
  /** Shown on the Build tab but not playable yet. */
  soon?: boolean
  /** The Learn episode it follows on the map: the lab is offered right after that episode. */
  after?: string
}

export const LABS: LabMeta[] = [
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
  },
  {
    id: 'trick',
    number: 3,
    title: 'Trick the AI',
    emoji: '🪄',
    tagline: 'A real image AI tells you what it sees, live. Draw or use your camera, and try to fool it.',
    terms: ['Image recognition', 'Confidence', 'Patterns, not meaning'],
    brief: {
      learn: 'That an image AI sees patterns, not meaning, so it can be confidently wrong.',
      before: 'You draw something, or show it to your camera. The AI names it live, twice a second.',
      build: 'Two missions: make it change its mind, then make it sure and wrong.',
      after: 'You look at your best tricks, and see why each one worked.',
    },
    minutes: 5,
    pairs: 'Part 2 · Inside the AI brain',
    after: 'how-ai-sees',
    runsOn: 'download',
    tier: 'free',
    pose: 'investigating',
    built: 'fooled a real image AI, and learned why it got fooled',
  },
  {
    id: 'autocomplete',
    number: 4,
    title: 'Your own autocomplete',
    emoji: '⌨️',
    tagline: 'Feed a phone keyboard a book, quiz yourself on its guesses, then let it write a story alone.',
    terms: ['Next-word prediction', 'Patterns in text', 'More data, better guesses'],
    brief: {
      learn: 'How an AI guesses the next word, using patterns it found in text. Chatbots work the same way, just much bigger.',
      before: 'You type on a phone keyboard that has never read anything. It suggests nothing.',
      build: 'You feed it a book and watch it note which word follows which. Then you guess what it will suggest.',
      after: 'It writes a story by itself. Swap the book, and the story changes completely.',
    },
    minutes: 4,
    pairs: 'Part 3 · How ChatGPT-style AI works',
    after: 'what-is-an-llm',
    runsOn: 'device',
    tier: 'free',
    pose: 'curious',
    built: 'built a next-word predictor from your own writing, the same idea that powers chatbots',
  },
  {
    id: 'chatbot',
    number: 5,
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
    number: 6,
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
    number: 7,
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
    number: 8,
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
    number: 9,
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
    number: 10,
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

import type { Episode } from '../content/types'
import { tuning } from './deep/track1'
import { tuningMore } from './deep/track1b'
import { engine } from './deep/track2'
import { engineMore } from './deep/track2b'
import { prompting } from './deep/track3'
import { promptingMore } from './deep/track3b'
import { ragPro } from './deep/track4'
import { agentsPro } from './deep/track5'
import { media } from './deep/track6'
import { world } from './deep/track7'

/**
 * Master · Deep dives: 70 next-level episodes that Learn skips, numbered 31 to 100
 * so Learn (1 to 30) and Master together make the full 100. Seven tracks of ten.
 * A topic without an episode yet shows as coming soon; one new deep dive opens each week.
 */

export type DeepTopic = { title: string; emoji: string }

export type Track = {
  id: string
  number: number
  title: string
  emoji: string
  blurb: string
  /** Builds on this Learn part. */
  after: string
  topics: DeepTopic[]
  /** Written episodes, in the same order as the first topics. */
  episodes: Episode[]
}

export const TRACKS: Track[] = [
  {
    id: 'track-tuning',
    number: 1,
    title: 'Tune, shrink and test models',
    emoji: '🔧',
    blurb: 'The words you see on every AI launch, finally clear: fine-tuning, LoRA, distillation, quantization and evals.',
    after: 'part-3',
    episodes: [...tuning, ...tuningMore],
    topics: [
      { title: 'Prompt, RAG or fine-tune?', emoji: '🎛️' },
      { title: 'LoRA: tuning on a budget', emoji: '🩹' },
      { title: 'Distillation', emoji: '⚗️' },
      { title: 'Quantization', emoji: '🗜️' },
      { title: 'Evals: proving it got better', emoji: '🧪' },
      { title: 'RLHF and DPO in depth', emoji: '👍' },
      { title: 'Synthetic data', emoji: '🧫' },
      { title: 'Catastrophic forgetting', emoji: '🫥' },
      { title: 'Reading a model card', emoji: '🪪' },
      { title: 'Open weights and licences', emoji: '📜' },
    ],
  },
  {
    id: 'track-engine',
    number: 2,
    title: 'Inside the engine',
    emoji: '⚙️',
    blurb: 'What really happens between your question and the answer, one level deeper than Learn.',
    after: 'part-2',
    episodes: [...engine, ...engineMore],
    topics: [
      { title: 'Activation functions', emoji: '📈' },
      { title: 'Loss functions', emoji: '🎯' },
      { title: 'Backpropagation, step by step', emoji: '🔙' },
      { title: 'Overfitting and how to stop it', emoji: '🧷' },
      { title: 'Logits and softmax', emoji: '🎲' },
      { title: 'Top-k and top-p sampling', emoji: '🎰' },
      { title: 'Positional encoding', emoji: '📍' },
      { title: 'Reasoning models: thinking before answering', emoji: '🧠' },
      { title: 'Mixture of experts', emoji: '👥' },
      { title: 'Scaling laws', emoji: '📏' },
    ],
  },
  {
    id: 'track-prompts',
    number: 3,
    title: 'Prompting like a pro',
    emoji: '✍️',
    blurb: 'Techniques that power users and AI engineers use every day.',
    after: 'part-4',
    episodes: [...prompting, ...promptingMore],
    topics: [
      { title: 'System prompts', emoji: '🧭' },
      { title: 'Few-shot examples that work', emoji: '🧩' },
      { title: 'Chain of thought', emoji: '🔗' },
      { title: 'Getting clean JSON out', emoji: '🧾' },
      { title: 'Prompt chaining', emoji: '⛓️' },
      { title: 'Long documents in one prompt', emoji: '📜' },
      { title: 'Prompt caching and cost', emoji: '💸' },
      { title: 'Prompt injection defence', emoji: '🛡️' },
      { title: 'Prompts for images', emoji: '🖼️' },
      { title: 'Prompt templates for teams', emoji: '📋' },
    ],
  },
  {
    id: 'track-rag',
    number: 4,
    title: 'RAG, the pro version',
    emoji: '📚',
    blurb: 'Make AI answer from your documents reliably, not just in a demo.',
    after: 'part-5',
    episodes: ragPro,
    topics: [
      { title: 'Chunking strategies', emoji: '✂️' },
      { title: 'Hybrid search', emoji: '🔀' },
      { title: 'Reranking', emoji: '🥇' },
      { title: 'Query rewriting', emoji: '🔁' },
      { title: 'Citations you can trust', emoji: '🔖' },
      { title: 'Metadata filters', emoji: '🏷️' },
      { title: 'Evaluating RAG', emoji: '🧪' },
      { title: 'GraphRAG', emoji: '🕸️' },
      { title: 'Long context vs RAG', emoji: '📏' },
      { title: 'Keeping answers fresh', emoji: '🔄' },
    ],
  },
  {
    id: 'track-agents',
    number: 5,
    title: 'Agents in the real world',
    emoji: '🤖',
    blurb: 'Design agents that plan, remember and stay safe with real money and data.',
    after: 'part-6',
    episodes: agentsPro,
    topics: [
      { title: 'Planning and task breakdown', emoji: '🗺️' },
      { title: 'Agent memory', emoji: '🧠' },
      { title: 'Designing good tools', emoji: '🧰' },
      { title: 'Guardrails', emoji: '🚧' },
      { title: 'Human in the loop', emoji: '🙋' },
      { title: 'Multi-agent patterns', emoji: '👥' },
      { title: 'Computer-use agents', emoji: '🖱️' },
      { title: 'Building an MCP server', emoji: '🔌' },
      { title: 'Cost and speed of agents', emoji: '⏱️' },
      { title: 'Testing agents', emoji: '🧪' },
    ],
  },
  {
    id: 'track-media',
    number: 6,
    title: 'Images, voice and video',
    emoji: '🎨',
    blurb: 'How AI sees, hears, speaks and creates beyond text.',
    after: 'part-3',
    episodes: media,
    topics: [
      { title: 'How diffusion paints', emoji: '🌫️' },
      { title: 'Models that see and read', emoji: '👁️' },
      { title: 'Speech to text', emoji: '🎙️' },
      { title: 'Text to speech and voice cloning', emoji: '🗣️' },
      { title: 'Video generation', emoji: '🎬' },
      { title: 'Editing images with AI', emoji: '🖌️' },
      { title: 'CLIP: matching words and pictures', emoji: '🔗' },
      { title: 'Reading documents and forms', emoji: '🧾' },
      { title: 'AI music', emoji: '🎵' },
      { title: 'Spotting deepfakes', emoji: '🕵️' },
    ],
  },
  {
    id: 'track-world',
    number: 7,
    title: 'AI and the world',
    emoji: '🌍',
    blurb: 'Safety, fairness, law, money and jobs: what every AI user should know.',
    after: 'part-6',
    episodes: world,
    topics: [
      { title: 'Bias and fairness', emoji: '⚖️' },
      { title: 'Privacy and your data', emoji: '🔒' },
      { title: 'Copyright and AI', emoji: '©️' },
      { title: 'Alignment and safety', emoji: '🛡️' },
      { title: 'AI laws around the world', emoji: '🏛️' },
      { title: 'What AI really costs', emoji: '💰' },
      { title: 'AI and energy', emoji: '⚡' },
      { title: 'AI and jobs', emoji: '💼' },
      { title: 'Benchmarks and leaderboards', emoji: '🏆' },
      { title: 'Using AI responsibly at work', emoji: '🤝' },
    ],
  },
]

export const DEEP_TOTAL = TRACKS.reduce((n, t) => n + t.topics.length, 0)
/**
 * Choice cards are written with the right answer first. Move it to a spot that varies
 * from card to card, so the answer is never given away by its position.
 */
function spreadAnswers(ep: Episode): Episode {
  return {
    ...ep,
    cards: ep.cards.map((c, i) => {
      if (c.type !== 'choice') return c
      const right = c.options.findIndex((o) => o.correct)
      const at = (ep.number + i) % c.options.length
      if (right < 0 || right === at) return c
      const rest = c.options.filter((_, k) => k !== right)
      return { ...c, options: [...rest.slice(0, at), c.options[right], ...rest.slice(at)] }
    }),
  }
}
for (const t of TRACKS) t.episodes = t.episodes.map(spreadAnswers)

export const deepEpisodes = TRACKS.flatMap((t) => t.episodes)
export const deepById = (id: string) => deepEpisodes.find((e) => e.id === id)
export const trackOf = (episodeId: string) => TRACKS.find((t) => t.episodes.some((e) => e.id === episodeId))!
export const trackById = (id: string) => TRACKS.find((t) => t.id === id)

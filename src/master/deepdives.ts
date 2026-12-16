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
  /** Episode titles and emojis, for lists. Filled in from the episodes below. */
  topics: DeepTopic[]
  episodes: Episode[]
}

export const TRACKS: Track[] = ([
  {
    id: 'track-tuning',
    number: 1,
    title: 'Making AI your own',
    emoji: '🔧',
    blurb: 'How people teach an AI new skills, make it smaller and cheaper, and check it really got better.',
    after: 'part-3',
    episodes: [...tuning, ...tuningMore],
  },
  {
    id: 'track-engine',
    number: 2,
    title: 'How AI thinks inside',
    emoji: '⚙️',
    blurb: 'What happens inside the AI between your question and its answer, in simple steps.',
    after: 'part-2',
    episodes: [...engine, ...engineMore],
  },
  {
    id: 'track-prompts',
    number: 3,
    title: 'Asking AI better',
    emoji: '✍️',
    blurb: 'Simple habits that get you much better answers from AI, every day.',
    after: 'part-4',
    episodes: [...prompting, ...promptingMore],
  },
  {
    id: 'track-rag',
    number: 4,
    title: 'AI that reads your documents',
    emoji: '📚',
    blurb: 'How to make AI answer correctly from your own files, every time.',
    after: 'part-5',
    episodes: ragPro,
  },
  {
    id: 'track-agents',
    number: 5,
    title: 'AI that does tasks for you',
    emoji: '🤖',
    blurb: 'AI helpers that plan, remember and take action, safely.',
    after: 'part-6',
    episodes: agentsPro,
  },
  {
    id: 'track-media',
    number: 6,
    title: 'Pictures, voice and video',
    emoji: '🎨',
    blurb: 'How AI sees, listens, talks and makes pictures, music and video.',
    after: 'part-3',
    episodes: media,
  },
  {
    id: 'track-world',
    number: 7,
    title: 'AI in the real world',
    emoji: '🌍',
    blurb: 'Fairness, privacy, laws, money and jobs: what everyone using AI should know.',
    after: 'part-6',
    episodes: world,
  },
] as Omit<Track, 'topics'>[]).map((t) => ({ ...t, topics: t.episodes.map((e) => ({ title: e.title, emoji: e.emoji })) }))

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

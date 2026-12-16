import type { Episode, Part } from './types'
import { part1 } from './part1'
import { part2 } from './part2'
import { part3 } from './part3'
import { part4 } from './part4'
import { part5 } from './part5'
import { part6 } from './part6'

/**
 * The whole Learn journey, in map order. Add a part here and it appears on the map.
 * A part marked `optional` is a deep dive: it sits on the map where it fits, but the main path skips it.
 */
export const parts: Part[] = [part1, part2, part3, part4, part5, part6]

export const allEpisodes: Episode[] = parts.flatMap((p) => p.episodes)

/** The parts and episodes of the main path, without the optional deep dives. */
export const mainParts: Part[] = parts.filter((p) => !p.optional)
export const mainEpisodes: Episode[] = mainParts.flatMap((p) => p.episodes)

export const episodeById = (id: string) => allEpisodes.find((e) => e.id === id)

export const partOf = (id: string) => parts.find((p) => p.episodes.some((e) => e.id === id))!

/**
 * How the app names a part: "Part 2" counts only main-path parts, so a deep dive leaves no gap.
 * (The `number` fields stay as written, for the search-engine pages.)
 */
export function partLabel(part: Part) {
  return part.optional ? 'Deep dive' : `Part ${mainParts.indexOf(part) + 1}`
}

/** "2 of 5": where an episode sits in its own part. */
export function placeInPart(ep: Episode) {
  const part = partOf(ep.id)
  return { n: part.episodes.indexOf(ep) + 1, of: part.episodes.length }
}

/** Each part can be started any time; inside a part, episodes open one after another. */
export function isUnlocked(id: string, completed: string[]) {
  const eps = partOf(id).episodes
  const i = eps.findIndex((e) => e.id === id)
  return i === 0 || completed.includes(eps[i - 1].id)
}

/**
 * Where the journey continues: a half-finished episode, else the next one after the last finished.
 * The main path skips deep dives, unless the learner is in the middle of one.
 */
export function nextUp(p: { completed: string[]; lastId: string | null; resume: { id: string } | null }): Episode | null {
  const open = (e: Episode) => !p.completed.includes(e.id)
  const resumed = p.resume && episodeById(p.resume.id)
  if (resumed && open(resumed)) return resumed
  const lastPart = p.lastId ? partOf(p.lastId) : null
  if (lastPart?.optional) {
    const inDive = lastPart.episodes.find(open)
    if (inDive) return inDive
  }
  const from = p.lastId ? Math.max(0, mainEpisodes.findIndex((e) => e.id === p.lastId) + 1) : 0
  const afterDive = lastPart?.optional ? mainEpisodes.findIndex((e) => partOf(e.id) === parts[parts.indexOf(lastPart) + 1]) : -1
  const start = afterDive >= 0 ? afterDive : from
  return mainEpisodes.slice(start).find(open) ?? mainEpisodes.find(open) ?? allEpisodes.find(open) ?? null
}

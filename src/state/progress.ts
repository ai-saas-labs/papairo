import { useCallback, useEffect, useState } from 'react'

export type Rating = 'meh' | 'good' | 'love'

export type Progress = {
  name: string
  onboarded: boolean
  xp: number
  completed: string[]
  /** The episode finished most recently: the journey continues from here. */
  lastId: string | null
  streak: number
  lastDay: string | null
  /** A half-finished episode, so leaving never loses your spot. */
  resume: { id: string; idx: number; xp: number } | null
  ratings: Record<string, Rating>
  /** Tapped "Tell me when Build is ready". */
  buildInterest: boolean
  /** Build labs finished, by lab id. */
  labsDone: string[]
  /** Answer to "What are you liking so far?", asked once. Null until answered. */
  likes: string[] | null
  /** Master boss rounds: best stars (1 to 3) per cleared boss, by boss id. */
  bossStars: Record<string, number>
  /** AI Passport: number and issue day, set the first time it is opened. */
  passport: { no: string; issued: string } | null
  /** Master deep-dive episodes finished, by episode id. Kept apart from Learn's list. */
  deepDone: string[]
}

const KEY = 'papairo.progress.v1'

const fresh: Progress = {
  name: '',
  onboarded: false,
  xp: 0,
  completed: [],
  lastId: null,
  streak: 0,
  lastDay: null,
  resume: null,
  ratings: {},
  buildInterest: false,
  labsDone: [],
  likes: null,
  bossStars: {},
  passport: null,
  deepDone: [],
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...fresh, ...JSON.parse(raw) } : fresh
  } catch {
    return fresh
  }
}

/** Local calendar day, so a streak rolls over at the learner's midnight, not UTC's. */
function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function bumpStreak(p: Progress): Progress {
  const t = day()
  if (p.lastDay === t) return p
  return { ...p, lastDay: t, streak: p.lastDay === day(-1) ? p.streak + 1 : 1 }
}

/** The streak as it stands today: it lapses if a whole day was missed. */
export function liveStreak(p: Progress) {
  return p.lastDay === day() || p.lastDay === day(-1) ? p.streak : 0
}

export const learnedToday = (p: Progress) => p.lastDay === day()

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress))
    } catch {
      /* storage unavailable: progress lasts for this visit only */
    }
  }, [progress])

  const finishEpisode = useCallback((id: string, xpEarned: number) => {
    setProgress((p) =>
      bumpStreak({
        ...p,
        xp: p.xp + xpEarned,
        lastId: id,
        resume: null,
        completed: p.completed.includes(id) ? p.completed : [...p.completed, id],
      }),
    )
  }, [])

  const saveSpot = useCallback((resume: Progress['resume']) => {
    setProgress((p) => ({ ...p, resume }))
  }, [])

  const rate = useCallback((id: string, rating: Rating) => {
    setProgress((p) => ({ ...p, ratings: { ...p.ratings, [id]: rating } }))
  }, [])

  const like = useCallback((likes: string[]) => setProgress((p) => ({ ...p, likes })), [])

  const wantBuild = useCallback(() => setProgress((p) => ({ ...p, buildInterest: true })), [])

  const finishLab = useCallback((id: string, xpEarned: number) => {
    setProgress((p) =>
      bumpStreak({
        ...p,
        xp: p.xp + (p.labsDone.includes(id) ? 0 : xpEarned),
        labsDone: p.labsDone.includes(id) ? p.labsDone : [...p.labsDone, id],
      }),
    )
  }, [])

  /** A cleared boss round: keep the best stars, and pay XP only for stars not earned before. */
  const finishBoss = useCallback((id: string, stars: number, xpPerStar: number) => {
    setProgress((p) => {
      const best = p.bossStars[id] ?? 0
      return bumpStreak({
        ...p,
        xp: p.xp + Math.max(0, stars - best) * xpPerStar,
        bossStars: { ...p.bossStars, [id]: Math.max(best, stars) },
      })
    })
  }, [])

  const finishDeep = useCallback((id: string, xpEarned: number) => {
    setProgress((p) =>
      bumpStreak({
        ...p,
        xp: p.xp + (p.deepDone.includes(id) ? 0 : xpEarned),
        deepDone: p.deepDone.includes(id) ? p.deepDone : [...p.deepDone, id],
      }),
    )
  }, [])

  const issuePassport = useCallback(() => {
    setProgress((p) => {
      if (p.passport) return p
      const no = 'PA' + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(36).padStart(2, '0')).join('').toUpperCase().slice(0, 7)
      return { ...p, passport: { no, issued: day() } }
    })
  }, [])


  const onboard = useCallback((name: string) => {
    setProgress((p) => ({ ...p, name: name.trim(), onboarded: true }))
  }, [])

  const setName = useCallback((name: string) => setProgress((p) => ({ ...p, name: name.trim().slice(0, 24) })), [])

  const reset = useCallback(() => setProgress(fresh), [])

  return { progress, finishEpisode, finishLab, finishBoss, finishDeep, issuePassport, setName, saveSpot, rate, like, wantBuild, onboard, reset }
}

const RANKS: [number, string][] = [
  [30, 'Agent Architect'],
  [25, 'Data Wrangler'],
  [21, 'Prompt Pro'],
  [18, 'Language Whisperer'],
  [10, 'Brain Builder'],
  [5, 'AI Explorer'],
  [1, 'First Fold'],
  [0, 'Blank Paper'],
]

/** Every finished episode is a level up. You start as a blank sheet of paper. */
export function levelFor(completed: number) {
  return { level: completed + 1, title: RANKS.find(([n]) => completed >= n)![1] }
}

/** A new rank is the real level-up moment: it comes after episodes 1, 5, 10, 18, 21, 25 and 30, not after every one. */
export function rankedUp(completed: number) {
  return completed > 0 && levelFor(completed).title !== levelFor(completed - 1).title
}

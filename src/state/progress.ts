import { useCallback, useEffect, useState } from 'react'

export type Progress = {
  name: string
  onboarded: boolean
  xp: number
  completed: string[]
  streak: number
  lastDay: string | null
}

const KEY = 'papairo.progress.v1'

const fresh: Progress = { name: '', onboarded: false, xp: 0, completed: [], streak: 0, lastDay: null }

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...fresh, ...JSON.parse(raw) } : fresh
  } catch {
    return fresh
  }
}

const today = () => new Date().toISOString().slice(0, 10)

function bumpStreak(p: Progress): Progress {
  const t = today()
  if (p.lastDay === t) return p
  const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  return { ...p, lastDay: t, streak: p.lastDay === y ? p.streak + 1 : 1 }
}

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
        completed: p.completed.includes(id) ? p.completed : [...p.completed, id],
      }),
    )
  }, [])

  const onboard = useCallback((name: string) => {
    setProgress((p) => ({ ...p, name: name.trim(), onboarded: true }))
  }, [])

  const reset = useCallback(() => setProgress(fresh), [])

  return { progress, finishEpisode, onboard, reset }
}

/** Every finished episode is a level up. You start as a blank sheet of paper. */
export function levelFor(completed: number, titles: string[]) {
  return { level: completed + 1, title: completed === 0 ? 'Blank Paper' : titles[completed - 1] ?? titles[titles.length - 1] }
}

import { useEffect, useState } from 'react'
import { allEpisodes, episodeById, nextUp, partOf } from './content'
import { useProgress } from './state/progress'
import { Welcome } from './screens/Welcome'
import { Journey } from './screens/Journey'
import { Lesson } from './screens/Lesson'
import { LevelUp } from './screens/LevelUp'
import { preloadPapi } from './components/Papi'
import { track } from './lib/track'

type View =
  | { name: 'journey' }
  | { name: 'lesson'; id: string }
  | { name: 'levelup'; id: string; xp: number; replay: boolean }

export default function App() {
  const { progress, finishEpisode, saveSpot, rate, wantBuild, onboard, reset } = useProgress()
  const [view, setView] = useState<View>({ name: 'journey' })

  useEffect(() => {
    preloadPapi(['happy', 'curious', 'thinking', 'proud', 'excited', 'graduation'])
    preloadPapi(['happy', 'learning', 'proud', 'oops', 'level-up'], true)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view])

  if (!progress.onboarded)
    return (
      <Welcome
        onStart={(name) => {
          onboard(name)
          track('onboarded', { gave_name: name.trim() !== '' })
          // Straight into the first lesson: the fastest way to show what Papairo is.
          setView({ name: 'lesson', id: allEpisodes[0].id })
        }}
      />
    )

  const open = (id: string) => {
    track('episode_start', { episode: id, replay: progress.completed.includes(id) })
    setView({ name: 'lesson', id })
  }

  if (view.name === 'lesson') {
    const ep = episodeById(view.id)!
    const replay = progress.completed.includes(ep.id)
    const spot = !replay && progress.resume?.id === ep.id ? progress.resume : null
    return (
      <Lesson
        key={ep.id}
        episode={ep}
        replay={replay}
        startAt={spot?.idx ?? 0}
        startXp={spot?.xp ?? 0}
        onExit={(idx, xp) => {
          if (!replay) saveSpot(idx > 0 ? { id: ep.id, idx, xp } : null)
          track('episode_exit', { episode: ep.id, card: idx + 1, of: ep.cards.length })
          setView({ name: 'journey' })
        }}
        onFinish={(xp) => {
          finishEpisode(ep.id, replay ? 0 : xp)
          track('episode_complete', { episode: ep.id, xp, replay })
          setView({ name: 'levelup', id: ep.id, xp: replay ? 0 : xp, replay })
        }}
      />
    )
  }

  if (view.name === 'levelup') {
    const ep = episodeById(view.id)!
    const part = partOf(ep.id)
    const next = nextUp(progress)
    return (
      <LevelUp
        part={part}
        episode={ep}
        xpGained={view.xp}
        replay={view.replay}
        progress={progress}
        next={next}
        onRate={(r) => {
          rate(ep.id, r)
          track('episode_rating', { episode: ep.id, rating: r })
        }}
        onNext={next ? () => open(next.id) : null}
        onHome={() => setView({ name: 'journey' })}
      />
    )
  }

  return (
    <Journey
      progress={progress}
      onOpen={open}
      onWantBuild={(what) => {
        wantBuild()
        track('interest', { feature: what })
      }}
      onSeeSkills={() => track('skills_open', { skills: progress.completed.length })}
      onReset={() => {
        reset()
        setView({ name: 'journey' })
      }}
    />
  )
}

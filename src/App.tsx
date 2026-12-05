import { useEffect, useState } from 'react'
import { part1 } from './content/part1'
import { useProgress } from './state/progress'
import { Welcome } from './screens/Welcome'
import { Journey } from './screens/Journey'
import { Lesson } from './screens/Lesson'
import { LevelUp } from './screens/LevelUp'
import { preloadPapi } from './components/Papi'

type View =
  | { name: 'journey' }
  | { name: 'lesson'; id: string }
  | { name: 'levelup'; id: string; xp: number }

export default function App() {
  const { progress, finishEpisode, onboard, reset } = useProgress()
  const [view, setView] = useState<View>({ name: 'journey' })
  const part = part1

  useEffect(() => {
    preloadPapi(['happy', 'excited', 'curious', 'thinking', 'oops', 'proud', 'learning', 'level-up', 'graduation'])
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view])

  if (!progress.onboarded) return <Welcome onStart={onboard} />

  if (view.name === 'lesson') {
    const ep = part.episodes.find((e) => e.id === view.id)!
    return (
      <Lesson
        key={ep.id}
        episode={ep}
        onExit={() => setView({ name: 'journey' })}
        onFinish={(xp) => {
          finishEpisode(ep.id, xp)
          setView({ name: 'levelup', id: ep.id, xp })
        }}
      />
    )
  }

  if (view.name === 'levelup') {
    const ep = part.episodes.find((e) => e.id === view.id)!
    const next = part.episodes.find((e) => !progress.completed.includes(e.id))
    return (
      <LevelUp
        part={part}
        episode={ep}
        xpGained={view.xp}
        completedCount={progress.completed.length}
        name={progress.name}
        nextTitle={next?.title ?? null}
        onNext={next ? () => setView({ name: 'lesson', id: next.id }) : null}
        onHome={() => setView({ name: 'journey' })}
      />
    )
  }

  return (
    <Journey
      part={part}
      progress={progress}
      onOpen={(id) => setView({ name: 'lesson', id })}
      onReset={() => {
        reset()
        setView({ name: 'journey' })
      }}
    />
  )
}

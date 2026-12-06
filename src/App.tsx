import { useEffect, useState } from 'react'
import { allEpisodes, episodeById, nextUp, partOf } from './content'
import { useProgress } from './state/progress'
import { Welcome } from './screens/Welcome'
import { Journey } from './screens/Journey'
import { Lesson } from './screens/Lesson'
import { LevelUp, LIKES } from './screens/LevelUp'
import { preloadPapi } from './components/Papi'
import { track } from './lib/track'
import { BuildHub } from './build/BuildHub'
import { LabBrief, LabDone } from './build/LabFrame'
import { labById } from './build/labs'
import { TeachLab } from './build/labs/TeachLab'
import { KnobsLab } from './build/labs/KnobsLab'
import { TokenLab } from './build/labs/TokenLab'
import { PromptGym } from './build/labs/PromptGym'
import { NotesLab } from './build/labs/NotesLab'
import { AgentLab } from './build/labs/AgentLab'
import type { LabProps } from './build/labs/types'

const LAB_VIEWS: Record<string, (p: LabProps) => React.ReactElement> = {
  teach: TeachLab,
  knobs: KnobsLab,
  tokens: TokenLab,
  prompts: PromptGym,
  notes: NotesLab,
  agent: AgentLab,
}
const LAB_XP = 50

type View =
  | { name: 'journey' }
  | { name: 'lesson'; id: string }
  | { name: 'levelup'; id: string; xp: number; replay: boolean }
  | { name: 'build' }
  | { name: 'lab'; id: string; started: boolean }
  | { name: 'labdone'; id: string; facts: string[]; xp: number }

export default function App() {
  const { progress, finishEpisode, finishLab, saveSpot, rate, like, wantBuild, onboard, reset } = useProgress()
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
        onLike={(picked) => {
          like(picked)
          // One true/false per option, so PostHog can count each one, plus the whole pick as text.
          track('liking_feedback', {
            ...Object.fromEntries(LIKES.map((l) => [`likes_${l.id}`, picked.includes(l.id)])),
            picked: picked.join(','),
            episodes_done: progress.completed.length,
          })
        }}
        onNext={next ? () => open(next.id) : null}
        onHome={() => setView({ name: 'journey' })}
      />
    )
  }

  if (view.name === 'build')
    return (
      <BuildHub
        progress={progress}
        onOpen={(id) => {
          track('lab_start', { lab: id, replay: progress.labsDone.includes(id) })
          setView({ name: 'lab', id, started: false })
        }}
        onLearn={() => setView({ name: 'journey' })}
        onMaster={() => track('interest', { feature: 'master' })}
        onWant={(labId) => track('interest', { feature: `lab_${labId}` })}
      />
    )

  if (view.name === 'lab') {
    const lab = labById(view.id)
    if (lab.soon) return null
    if (lab.brief && !view.started)
      return (
        <LabBrief
          lab={lab}
          onExit={() => {
            track('lab_exit', { lab: lab.id, at: 'brief' })
            setView({ name: 'build' })
          }}
          onStart={() => {
            track('lab_begin', { lab: lab.id })
            setView({ ...view, started: true })
          }}
        />
      )
    const View = LAB_VIEWS[lab.id]
    return (
      <View
        key={lab.id}
        lab={lab}
        onExit={() => {
          track('lab_exit', { lab: lab.id })
          setView({ name: 'build' })
        }}
        onFinish={(facts) => {
          const xp = progress.labsDone.includes(lab.id) ? 0 : LAB_XP
          finishLab(lab.id, LAB_XP)
          track('lab_complete', { lab: lab.id })
          setView({ name: 'labdone', id: lab.id, facts, xp })
        }}
      />
    )
  }

  if (view.name === 'labdone')
    return <LabDone lab={labById(view.id)} facts={view.facts} xp={view.xp} onBack={() => setView({ name: 'build' })} />

  return (
    <Journey
      progress={progress}
      onOpen={open}
      onWantBuild={(what) => {
        wantBuild()
        track('interest', { feature: what })
      }}
      onBuild={() => setView({ name: 'build' })}
      onSeeSkills={() => track('skills_open', { skills: progress.completed.length })}
      onReset={() => {
        reset()
        setView({ name: 'journey' })
      }}
    />
  )
}

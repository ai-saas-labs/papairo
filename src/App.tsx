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
import { labAfter, labById } from './build/labs'
import { CameraLab } from './build/labs/CameraLab'
import { VoiceLab } from './build/labs/VoiceLab'
import { NextWordLab } from './build/labs/NextWordLab'
import { TokenLab } from './build/labs/TokenLab'
import { WordMapLab } from './build/labs/WordMapLab'
import { ChatbotLab } from './build/labs/ChatbotLab'
import { MadeUpLab } from './build/labs/MadeUpLab'
import { MemoryLab } from './build/labs/MemoryLab'
import { NotesLab } from './build/labs/NotesLab'
import { ToolsLab } from './build/labs/ToolsLab'
import { AgentLab } from './build/labs/AgentLab'
import type { LabProps } from './build/labs/types'
import { MasterHub } from './master/MasterHub'
import { BossRound } from './master/BossRound'
import { Passport } from './master/Passport'
import { DeepDone, TrackView, nextDeep } from './master/DeepDives'
import { deepById, deepEpisodes, trackById, trackOf } from './master/deepdives'
import { BOSSES, bossById } from './master/bosses'
import { PRO_LOCKED } from './release'

const LAB_VIEWS: Record<string, (p: LabProps) => React.ReactElement> = {
  camera: CameraLab,
  voice: VoiceLab,
  nextword: NextWordLab,
  tokens: TokenLab,
  wordmap: WordMapLab,
  chatbot: ChatbotLab,
  madeup: MadeUpLab,
  memory: MemoryLab,
  notes: NotesLab,
  tools: ToolsLab,
  agent: AgentLab,
}
const LAB_XP = 50
/** XP per boss-round star. Only stars beyond your best pay out. */
const STAR_XP = 20

type View =
  | { name: 'journey' }
  | { name: 'lesson'; id: string }
  | { name: 'levelup'; id: string; xp: number; replay: boolean }
  /** `peek`: open with this coming-soon lab's sheet showing. */
  | { name: 'build'; peek?: string }
  /** `from`: the Build tab, or a stop on the Learn path (then the lab returns to the path). */
  | { name: 'lab'; id: string; started: boolean; from: 'build' | 'path' }
  | { name: 'labdone'; id: string; facts: string[]; xp: number; from: 'build' | 'path' }
  | { name: 'master' }
  | { name: 'boss'; id: string }
  | { name: 'passport' }
  | { name: 'track'; id: string }
  | { name: 'deep'; id: string }
  | { name: 'deepdone'; id: string; xp: number }

export default function App() {
  const { progress, finishEpisode, finishLab, finishBoss, finishDeep, issuePassport, setName, saveSpot, rate, like, wantBuild, onboard, reset } = useProgress()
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
        onStart={() => {
          onboard('')
          track('onboarded', { gave_name: false })
          // Straight into the first lesson: the fastest way to show what Papairo is.
          // Counted as a start like any other, so the episode 1 funnel sees every new learner.
          track('episode_start', { episode: allEpisodes[0].id, replay: false, from: 'welcome' })
          setView({ name: 'lesson', id: allEpisodes[0].id })
        }}
      />
    )

  const openDeep = (id: string) => {
    track('deep_start', { episode: id, replay: progress.deepDone.includes(id) })
    setView({ name: 'deep', id })
  }

  const open = (id: string, from: 'map' | 'next' = 'map') => {
    track('episode_start', { episode: id, replay: progress.completed.includes(id), from })
    setView({ name: 'lesson', id })
  }

  const openLab = (id: string, from: 'build' | 'path') => {
    // A lab that is not open yet (a Pro lab on the live site) never opens: show its "coming soon" sheet on the Build tab.
    if (labById(id).soon) return setView({ name: 'build', peek: id })
    track('lab_start', { lab: id, replay: progress.labsDone.includes(id), from })
    setView({ name: 'lab', id, started: false, from })
  }

  // Master is paid and not released on the live site: its hub is a look-only preview, and nothing in it opens.
  if (PRO_LOCKED && (['boss', 'passport', 'track', 'deep', 'deepdone'] as View['name'][]).includes(view.name)) {
    setView({ name: 'master' })
    return null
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
    const boss = BOSSES.find((b) => b.partId === part.id)
    const lab = labAfter(ep.id)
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
        lab={!view.replay && lab && !progress.labsDone.includes(lab.id) ? lab : null}
        onLab={(id) => openLab(id, 'path')}
        onName={(n) => {
          setName(n)
          track('name_given', { episodes_done: progress.completed.length })
        }}
        onNext={next ? () => open(next.id, 'next') : null}
        onHome={() => setView({ name: 'journey' })}
        onBoss={
          boss && !PRO_LOCKED
            ? () => {
                track('boss_offer_tap', { boss: boss.id, from: 'part_complete' })
                setView({ name: 'boss', id: boss.id })
              }
            : null
        }
      />
    )
  }

  if (view.name === 'master')
    return (
      <MasterHub
        progress={progress}
        onOpen={(id) => setView({ name: 'boss', id })}
        onTrack={(id) => {
          track('deep_track_open', { track: id })
          setView({ name: 'track', id })
        }}
        onDeep={openDeep}
        onPassport={() => {
          track('passport_open', { stamps: progress.completed.length })
          setView({ name: 'passport' })
        }}
        onLearn={() => setView({ name: 'journey' })}
        onBuild={() => setView({ name: 'build' })}
        onWant={(feature) => track('interest', { feature: `master_${feature}` })}
        locked={PRO_LOCKED}
      />
    )

  if (view.name === 'track')
    return <TrackView track={trackById(view.id)!} progress={progress} onPlay={openDeep} onExit={() => setView({ name: 'master' })} />

  if (view.name === 'deep') {
    const ep = deepById(view.id)!
    const replay = progress.deepDone.includes(ep.id)
    return (
      <Lesson
        key={ep.id}
        episode={ep}
        replay={replay}
        startAt={0}
        startXp={0}
        onExit={(idx) => {
          track('deep_exit', { episode: ep.id, card: idx + 1, of: ep.cards.length })
          setView({ name: 'track', id: trackOf(ep.id).id })
        }}
        onFinish={(xp) => {
          finishDeep(ep.id, replay ? 0 : xp)
          track('deep_complete', { episode: ep.id, xp, replay })
          setView({ name: 'deepdone', id: ep.id, xp: replay ? 0 : xp })
        }}
      />
    )
  }

  if (view.name === 'deepdone') {
    const ep = deepById(view.id)!
    const after = deepEpisodes.slice(deepEpisodes.indexOf(ep) + 1).find((e) => !progress.deepDone.includes(e.id)) ?? nextDeep(progress)
    return <DeepDone episode={ep} xp={view.xp} next={after} onNext={() => after && openDeep(after.id)} onBack={() => setView({ name: 'master' })} />
  }

  if (view.name === 'passport')
    return (
      <Passport
        progress={progress}
        onIssue={issuePassport}
        onName={setName}
        onExit={() => setView({ name: 'master' })}
        onAction={(what, ok) => track('passport_action', { what, ok })}
      />
    )

  if (view.name === 'boss') {
    const boss = bossById(view.id)!
    return (
      <BossRound
        key={boss.id}
        boss={boss}
        best={progress.bossStars[boss.id] ?? 0}
        xpPerStar={STAR_XP}
        onStart={() => track('boss_start', { boss: boss.id, replay: !!progress.bossStars[boss.id] })}
        onEnd={(stars, missed) => {
          if (stars > 0) finishBoss(boss.id, stars, STAR_XP)
          track('boss_end', { boss: boss.id, cleared: stars > 0, stars, missed: missed.map((i) => i + 1).join(',') })
        }}
        onExit={(at, round) => {
          if (at !== 'result') track('boss_exit', { boss: boss.id, at, round: round + 1 })
          setView({ name: 'master' })
        }}
      />
    )
  }

  if (view.name === 'build')
    return (
      <BuildHub
        key={view.peek ?? ''}
        progress={progress}
        peek={view.peek}
        onOpen={(id) => openLab(id, 'build')}
        onLearn={() => setView({ name: 'journey' })}
        onMaster={() => {
          track('master_open', { from: 'build' })
          setView({ name: 'master' })
        }}
        onWant={(labId) => track('interest', { feature: `lab_${labId}` })}
      />
    )

  if (view.name === 'lab') {
    const lab = labById(view.id)
    const back = () => setView(view.from === 'path' ? { name: 'journey' } : { name: 'build' })
    if (lab.soon) {
      setView({ name: 'build', peek: lab.id })
      return null
    }
    if (lab.brief && !view.started)
      return (
        <LabBrief
          lab={lab}
          onExit={() => {
            track('lab_exit', { lab: lab.id, at: 'brief' })
            back()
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
          back()
        }}
        onFinish={(facts) => {
          const xp = progress.labsDone.includes(lab.id) ? 0 : LAB_XP
          finishLab(lab.id, LAB_XP)
          track('lab_complete', { lab: lab.id, from: view.from })
          setView({ name: 'labdone', id: lab.id, facts, xp, from: view.from })
        }}
      />
    )
  }

  if (view.name === 'labdone')
    return view.from === 'path' ? (
      <LabDone lab={labById(view.id)} facts={view.facts} xp={view.xp} backLabel="Back to my journey →" onBack={() => setView({ name: 'journey' })} onOpenLab={(id) => openLab(id, 'build')} />
    ) : (
      <LabDone lab={labById(view.id)} facts={view.facts} xp={view.xp} onBack={() => setView({ name: 'build' })} onOpenLab={(id) => openLab(id, 'build')} />
    )

  return (
    <Journey
      progress={progress}
      onOpen={open}
      onOpenLab={(id) => openLab(id, 'path')}
      onWantBuild={(what) => {
        wantBuild()
        track('interest', { feature: what })
      }}
      onBuild={() => setView({ name: 'build' })}
      onMaster={() => {
        track('master_open', { from: 'learn' })
        setView({ name: 'master' })
      }}
      onSeeSkills={() => track('skills_open', { skills: progress.completed.length })}
      onReset={() => {
        reset()
        setView({ name: 'journey' })
      }}
    />
  )
}

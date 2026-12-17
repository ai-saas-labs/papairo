import { SideNav } from '../components/SideNav'
import { useEffect, useRef, useState } from 'react'
import type { Episode, Part } from '../content/types'
import { allEpisodes, isUnlocked, mainEpisodes, nextUp, partLabel, partOf, parts, placeInPart } from '../content'
import { OPEN_LABS, type LabMeta } from '../build/labs'
import { Papi } from '../components/Papi'
import { Logo } from '../components/Logo'
import { Sheet } from '../components/Sheet'
import { NotifyForm } from '../components/NotifyForm'
import { levelFor, liveStreak, learnedToday, type Progress } from '../state/progress'

type Props = {
  progress: Progress
  onOpen: (episodeId: string) => void
  onOpenLab: (labId: string) => void
  onWantBuild: (feature: 'build' | 'master') => void
  onBuild: () => void
  onMaster: () => void
  onSeeSkills: () => void
  onReset: () => void
}

const OFFSETS = [-70, -10, 70, 10]
const STEP = 112
const W = 320

const episodeTitle = (id: string) => allEpisodes.find((e) => e.id === id)?.title ?? ''

const SOON = {
  build: {
    emoji: '🛠️',
    title: 'Build is on the way',
    text: 'A hands-on sandbox to practise what you learn: write real prompts, tune a tiny model, and wire up your first AI agent, right in the browser.',
  },
  master: {
    emoji: '🏆',
    title: 'Master is on the way',
    text: 'Challenges, deeper dives into each topic and certificates you can share, for when the basics feel easy.',
  },
}

export function Journey({ progress, onOpen, onOpenLab, onWantBuild, onBuild, onMaster, onSeeSkills, onReset }: Props) {
  const [nudge, setNudge] = useState<string | null>(null)
  const [peek, setPeek] = useState<Episode | null>(null)
  const [soon, setSoon] = useState<'build' | 'master' | null>(null)
  const [voted, setVoted] = useState<string[]>([])
  const [skills, setSkills] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  // Parts the learner opened by hand. The part they are in is always open; the rest stay folded, so the map stays short.
  const [opened, setOpened] = useState<string[]>([])
  const currentRef = useRef<HTMLDivElement>(null)

  const total = mainEpisodes.length
  const done = progress.completed.length
  const doneMain = mainEpisodes.filter((e) => progress.completed.includes(e.id)).length
  const current = nextUp(progress)
  const currentPart = current ? partOf(current.id) : null
  const { title } = levelFor(done)
  const streak = liveStreak(progress)
  const greeting = progress.name ? `Hi ${progress.name}!` : 'Hi there!'
  const resumeIdx = current && progress.resume?.id === current.id ? progress.resume.idx : 0

  // Returning learners land on their spot, not at the top of a long map.
  useEffect(() => {
    if (done < 2) return
    // After the app's own scroll-to-top for a new screen.
    const t = setTimeout(() => currentRef.current?.scrollIntoView({ block: 'center' }), 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openSkills = () => {
    setSkills(true)
    onSeeSkills()
  }

  const tapLocked = (ep: Episode) => {
    setNudge(ep.id)
    navigator.vibrate?.([20, 40, 20])
    setTimeout(() => setNudge((n) => (n === ep.id ? null : n)), 1800)
  }

  const tapLockedLab = (lab: LabMeta) => {
    setNudge(lab.id)
    navigator.vibrate?.([20, 40, 20])
    setTimeout(() => setNudge((n) => (n === lab.id ? null : n)), 1800)
  }

  const toggle = (id: string) => setOpened((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))

  const renderPart = (part: Part) => {
    const eps = part.episodes
    const partDone = eps.filter((e) => progress.completed.includes(e.id)).length
    const isHere = currentPart?.id === part.id
    const showAll = opened.includes(part.id)
    const open = isHere || showAll
    const complete = partDone === eps.length
    const minutes = eps.reduce((m, e) => m + e.minutes, 0)

    // Episodes, with each playable lab placed right after the episode it puts into practice.
    type Item = { kind: 'ep'; ep: Episode; i: number } | { kind: 'lab'; lab: LabMeta }
    const all: Item[] = eps.flatMap((ep, i) => {
      const lab = OPEN_LABS.find((l) => l.after === ep.id)
      return lab ? [{ kind: 'ep' as const, ep, i }, { kind: 'lab' as const, lab }] : [{ kind: 'ep' as const, ep, i }]
    })
    // In the part you are in, show only the next couple of steps until you ask for the whole part.
    const curIdx = all.findIndex((it) => it.kind === 'ep' && it.ep.id === current?.id)
    const cut = !showAll && isHere && curIdx >= 0 ? Math.min(all.length, curIdx + 3) : all.length
    const items = all.slice(0, cut)
    const hidden = all.slice(cut).filter((it) => it.kind === 'ep').length

    const pts = items.map((_, i) => ({ x: W / 2 + OFFSETS[i % OFFSETS.length], y: 50 + i * STEP }))
    const d = pts.reduce(
      (acc, p, i) => (i === 0 ? `M${p.x} ${p.y}` : `${acc} C${pts[i - 1].x} ${pts[i - 1].y + STEP / 2}, ${p.x} ${p.y - STEP / 2}, ${p.x} ${p.y}`),
      '',
    )
    // The gold line runs through the unbroken run of finished steps from the top of the part.
    const isDoneItem = (it: Item) => (it.kind === 'ep' ? progress.completed.includes(it.ep.id) : progress.labsDone.includes(it.lab.id))
    let run = 0
    while (run < items.length && isDoneItem(items[run])) run++
    const height = items.length ? pts[pts.length - 1].y + 56 : 0
    const segs = Math.max(1, items.length - 1)

    return (
      <section
        key={part.id}
        id={part.id}
        className={`part ${complete ? 'part--done' : ''} ${part.optional ? 'part--dive' : ''} ${open ? '' : 'part--folded'}`}
        aria-label={`${partLabel(part)}: ${part.title}`}
      >
        <button className="part-head" onClick={() => !isHere && toggle(part.id)} aria-expanded={open} disabled={isHere}>
          <span className="part-emoji">{part.emoji}</span>
          <span className="part-text">
            <small>
              {partLabel(part)}
              {part.optional && <em className="part-optional">optional</em>}
            </small>
            <strong>{part.title}</strong>
            <span>
              {complete
                ? `✓ ${part.outcome.stage}`
                : part.optional && partDone === 0
                  ? `Want to see inside the AI brain? ${eps.length} bonus episodes, ~${minutes} min.`
                  : open
                    ? part.blurb
                    : `${eps.length} episodes · ~${minutes} min · ${part.blurb}`}
            </span>
          </span>
          <span className="part-count">{complete ? '✓' : open || partDone ? `${partDone}/${eps.length}` : <span aria-hidden>▾</span>}</span>
        </button>

        {open && (
          <div className="path" style={{ height }}>
            <svg className="path-line" viewBox={`0 0 ${W} ${height}`} width={W} height={height} aria-hidden>
              <path d={d} className="path-track" />
              <path d={d} className="path-done" pathLength={segs} strokeDasharray={`${Math.max(0, Math.min(run, segs))} ${segs + 1}`} />
            </svg>
            {items.map((it, i) => {
              const off = OFFSETS[i % OFFSETS.length]
              const side = off <= 0 ? 'right' : 'left'
              if (it.kind === 'lab') {
                const lab = it.lab
                const labDone = progress.labsDone.includes(lab.id)
                const ready = progress.completed.includes(lab.after!)
                return (
                  <div key={lab.id} className={`node-wrap node-wrap--${side}`} style={{ left: `calc(50% + ${off}px)`, top: pts[i].y }}>
                    <button
                      className={`node node--lab ${labDone ? 'node--done' : ''} ${ready && !labDone ? 'node--lab-ready' : ''} ${!ready ? 'node--locked' : ''} ${nudge === lab.id ? 'shake' : ''}`}
                      onClick={() => (ready ? onOpenLab(lab.id) : tapLockedLab(lab))}
                      aria-label={`Lab: ${lab.title}${!ready ? ' (locked)' : labDone ? ' (done)' : ''}`}
                    >
                      <span className="node-face">{labDone ? '⭐' : '🛠️'}</span>
                    </button>
                    <div className={`node-label ${!ready ? 'muted' : ''}`} aria-hidden>
                      <small>Lab · try it for real</small>
                      {lab.title}
                    </div>
                    {nudge === lab.id && <div className="nudge">Finish “{episodeTitle(lab.after!)}” first 🙂</div>}
                  </div>
                )
              }
              const ep = it.ep
              const isDone = progress.completed.includes(ep.id)
              const isCurrent = current?.id === ep.id
              const locked = !isDone && !isUnlocked(ep.id, progress.completed)
              return (
                <div key={ep.id} ref={isCurrent ? currentRef : undefined} className={`node-wrap node-wrap--${side}`} style={{ left: `calc(50% + ${off}px)`, top: pts[i].y }}>
                  <button
                    className={`node ${isDone ? 'node--done' : ''} ${isCurrent ? 'node--current' : ''} ${locked ? 'node--locked' : ''} ${nudge === ep.id ? 'shake' : ''}`}
                    onClick={() => (locked ? tapLocked(ep) : setPeek(ep))}
                    aria-label={`${ep.title}${locked ? ' (locked)' : isDone ? ' (done)' : ''}`}
                  >
                    <span className="node-face">{locked ? '🔒' : isDone ? '⭐' : ep.emoji}</span>
                  </button>
                  <div className={`node-label ${locked ? 'muted' : ''}`} aria-hidden>
                    <small>{isCurrent ? 'Up next' : `~${ep.minutes} min`}</small>
                    {ep.title}
                  </div>
                  {isCurrent && (
                    <div className="node-papi" aria-hidden>
                      <Papi pose={done === 0 ? 'happy' : 'curious'} size={74} />
                    </div>
                  )}
                  {nudge === ep.id && <div className="nudge">Finish “{eps[it.i - 1].title}” first 🙂</div>}
                </div>
              )
            })}
          </div>
        )}
        {open && hidden > 0 && (
          <button className="part-more" onClick={() => toggle(part.id)}>
            + {hidden} more in this part · show all
          </button>
        )}
        {showAll && isHere && cut === all.length && all.length > curIdx + 3 && (
          <button className="part-more" onClick={() => toggle(part.id)}>
            Show less
          </button>
        )}
      </section>
    )
  }

  return (
    <div className="screen journey">
      <SideNav active="learn" progress={progress} onBuild={onBuild} onMaster={onMaster} />
      <header className="topbar">
        <Logo size={24} />
        <div className="stats">
          <span className={`stat ${streak === 0 ? 'stat--off' : ''}`} title={learnedToday(progress) ? 'Day streak. Done for today!' : 'Day streak. Finish an episode today to keep it.'}>
            🔥 {streak}
          </span>
          <span className="stat" title="XP earned">⭐ {progress.xp}</span>
        </div>
      </header>

      <nav className="modes" aria-label="Papairo modes">
        <button className="mode mode--on" aria-current="page">📖 Learn</button>
        <button className="mode" onClick={onBuild}>🛠️ Build <span className="mode-new">new</span></button>
        <button className="mode" onClick={onMaster}>🏆 Master <span className="mode-new">new</span></button>
      </nav>

      <div className="journey-main">
        <section className="hero">
          <div className="hero-text">
            <p className="hero-hi">{current ? greeting : `You did it${progress.name ? `, ${progress.name}` : ''}!`}</p>
            <p className="hero-level">
              <strong>{title}</strong> · ⭐ {progress.xp} XP
            </p>
            <div className="part-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Episodes finished">
              <div className="part-progress-fill" style={{ width: `${(done / total) * 100}%` }} />
            </div>
            <p className="hero-sub">
              {doneMain} of {total} episodes done
            </p>
            {done > 0 && (
              <button className="hero-skills" onClick={openSkills}>
                🧠 {done} skill{done === 1 ? '' : 's'} so far <span aria-hidden>›</span>
              </button>
            )}
          </div>
          <Papi pose={!current ? 'graduation' : done === 0 ? 'happy' : 'proud'} size={current ? 108 : 130} />
        </section>

        {current && (
          <button className="continue-card" onClick={() => onOpen(current.id)}>
            <span className="continue-emoji">{current.emoji}</span>
            <span className="continue-text">
              <small>
                {resumeIdx > 0 ? `Pick up where you left off · card ${resumeIdx + 1} of ${current.cards.length}` : `${done === 0 ? 'Start here' : 'Up next'} · ~${current.minutes} min${currentPart && placeInPart(current).n > 1 ? ` · ${placeInPart(current).of - placeInPart(current).n + 1} left in ${partLabel(currentPart)}` : ''}`}
              </small>
              <strong>{current.title}</strong>
            </span>
            <span className="continue-go" aria-hidden>▶</span>
          </button>
        )}

        {parts.map(renderPart)}

        <button className="teaser" onClick={onBuild}>
          <Papi pose="building" size={84} motion="none" />
          <span>
            <small>New · Build</small>
            <strong>Build what you learn</strong>
            <em>Hands-on labs: teach your camera, build your own chatbot, give an AI tools.</em>
          </span>
        </button>

        <footer className="foot">
          <NotifyForm source="journey_footer" />
          <p className="foot-note">More episodes are on the way. Your progress is saved on this device.</p>
          <button className="btn-link btn-link--muted" onClick={() => (confirmReset ? onReset() : setConfirmReset(true))} onBlur={() => setConfirmReset(false)}>
            {confirmReset ? 'Tap again to erase your progress' : 'Start over'}
          </button>
          <p className="foot-note">
            <a className="notify-privacy" href="/privacy/" target="_blank" rel="noopener">
              Privacy and cookies
            </a>
          </p>
        </footer>
      </div>

      {/* Desktop only (hidden below 1024px): uses the space beside the path. */}
      <aside className="journey-side" aria-label="Your progress">
        <section className="side-card">
          <h2 className="side-title">Your path</h2>
          <ol className="side-parts">
            {parts.map((part) => {
              const n = part.episodes.filter((e) => progress.completed.includes(e.id)).length
              const all = n === part.episodes.length
              const here = current ? part.episodes.some((e) => e.id === current.id) : false
              return (
                <li key={part.id}>
                  <button
                    className={`side-part ${all ? 'side-part--done' : ''} ${here ? 'side-part--here' : ''}`}
                    onClick={() => {
                      if (!here && !opened.includes(part.id)) toggle(part.id)
                      setTimeout(() => document.getElementById(part.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
                    }}
                  >
                    <span className="side-part-emoji" aria-hidden>
                      {all ? '⭐' : part.emoji}
                    </span>
                    <span className="side-part-text">
                      <strong>{part.title}</strong>
                      <span className="side-bar" aria-hidden>
                        <i style={{ width: `${(n / part.episodes.length) * 100}%` }} />
                      </span>
                    </span>
                    <span className="side-part-count">{part.optional && n === 0 ? 'bonus' : `${n}/${part.episodes.length}`}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>

        <section className="side-card side-card--skills">
          <h2 className="side-title">What you can do now</h2>
          {done === 0 ? (
            <p className="side-empty">Finish your first episode to earn your first skill. Each one takes about a minute.</p>
          ) : (
            <>
              <ul className="cando-list">
                {allEpisodes
                  .filter((e) => progress.completed.includes(e.id))
                  .slice(-3)
                  .reverse()
                  .map((e) => (
                    <li key={e.id}>{e.canDo}</li>
                  ))}
              </ul>
              <button className="side-more" onClick={openSkills}>
                See all {done} skill{done === 1 ? '' : 's'} <span aria-hidden>›</span>
              </button>
            </>
          )}
        </section>

        <button className="teaser teaser--side" onClick={onBuild}>
          <Papi pose="building" size={64} motion="none" />
          <span>
            <small>New · Build</small>
            <strong>Build what you learn</strong>
            <em>Free and Pro hands-on labs: you build it, then see it work.</em>
          </span>
        </button>

        <p className="side-tip">
          In an episode, <kbd>Enter</kbd> continues and <kbd>Esc</kbd> leaves.
        </p>
      </aside>

      {peek && (
        <Sheet onClose={() => setPeek(null)} label={peek.title}>
          <div className="peek">
            <span className="peek-emoji">{peek.emoji}</span>
            <small>
              {partLabel(partOf(peek.id))} · {placeInPart(peek).n} of {placeInPart(peek).of} · ~{peek.minutes} min
            </small>
            <h2>{peek.title}</h2>
            <p>{peek.tagline}</p>
            <button className="btn btn--primary btn--xl" autoFocus onClick={() => onOpen(peek.id)}>
              {progress.completed.includes(peek.id) ? 'Practise again' : progress.resume?.id === peek.id ? 'Continue' : 'Start'} ▶
            </button>
            {progress.completed.includes(peek.id) && <span className="peek-done">⭐ Finished · replays are just for practice</span>}
          </div>
        </Sheet>
      )}

      {skills && (
        <Sheet onClose={() => setSkills(false)} label="What you can do now">
          <div className="skills">
            <h2>What you can do now</h2>
            <p className="skills-sub">
              {progress.name ? `${progress.name}, every` : 'Every'} episode leaves you with one new skill. Here is everything you have picked up so far.
            </p>
            {parts.map((part) => {
              const earned = part.episodes.filter((e) => progress.completed.includes(e.id))
              const left = part.episodes.length - earned.length
              return (
                <section key={part.id} className={`skills-part ${earned.length === 0 ? 'skills-part--ahead' : ''}`}>
                  <header>
                    <span>{earned.length === 0 ? '🔒' : part.emoji}</span>
                    <div>
                      <small>{earned.length === 0 ? (part.optional ? 'Deep dive · optional' : 'Up ahead') : left === 0 ? `${partLabel(part)} · complete` : `${partLabel(part)} · ${earned.length} of ${part.episodes.length}`}</small>
                      <strong>{left === 0 ? part.outcome.stage : part.title}</strong>
                    </div>
                  </header>
                  {earned.length > 0 && (
                    <ul className="cando-list">
                      {earned.map((e) => (
                        <li key={e.id}>{e.canDo}</li>
                      ))}
                    </ul>
                  )}
                  {earned.length > 0 && left > 0 && (
                    <p className="skills-more">
                      {left} more to unlock here, then: {part.outcome.stage.charAt(0).toLowerCase() + part.outcome.stage.slice(1)}.
                    </p>
                  )}
                </section>
              )
            })}
          </div>
        </Sheet>
      )}

      {soon && (
        <Sheet onClose={() => setSoon(null)} label={SOON[soon].title}>
          <div className="peek">
            <Papi pose="building" size={130} motion="pop" />
            <h2>{SOON[soon].title}</h2>
            <p>{SOON[soon].text}</p>
            {voted.includes(soon) ? (
              <>
                <p className="peek-thanks">Thanks! Your vote is counted 💜</p>
                <NotifyForm source={`soon_${soon}`} title="Want an email when it opens?" />
              </>
            ) : (
              <button
                className="btn btn--gold btn--xl"
                onClick={() => {
                  onWantBuild(soon)
                  setVoted((v) => [...v, soon])
                }}
              >
                👍 I want this
              </button>
            )}
            <button className="btn-link" onClick={() => setSoon(null)}>
              Back to learning
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

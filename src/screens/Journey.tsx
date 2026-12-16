import { useEffect, useRef, useState } from 'react'
import type { Episode, Part } from '../content/types'
import { allEpisodes, isUnlocked, nextUp, parts } from '../content'
import { Papi } from '../components/Papi'
import { Logo } from '../components/Logo'
import { Sheet } from '../components/Sheet'
import { NotifyForm } from '../components/NotifyForm'
import { levelFor, liveStreak, learnedToday, type Progress } from '../state/progress'

type Props = {
  progress: Progress
  onOpen: (episodeId: string) => void
  onWantBuild: (feature: 'build' | 'master') => void
  onBuild: () => void
  onMaster: () => void
  onSeeSkills: () => void
  onReset: () => void
}

const OFFSETS = [-70, -10, 70, 10]
const STEP = 112
const W = 320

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

export function Journey({ progress, onOpen, onWantBuild, onBuild, onMaster, onSeeSkills, onReset }: Props) {
  const [nudge, setNudge] = useState<string | null>(null)
  const [peek, setPeek] = useState<Episode | null>(null)
  const [soon, setSoon] = useState<'build' | 'master' | null>(null)
  const [voted, setVoted] = useState<string[]>([])
  const [skills, setSkills] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const currentRef = useRef<HTMLDivElement>(null)

  const total = allEpisodes.length
  const done = progress.completed.length
  const current = nextUp(progress)
  const { level, title } = levelFor(done)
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

  const renderPart = (part: Part) => {
    const eps = part.episodes
    const partDone = eps.filter((e) => progress.completed.includes(e.id)).length
    const pts = eps.map((_, i) => ({ x: W / 2 + OFFSETS[i % OFFSETS.length], y: 50 + i * STEP }))
    const d = pts.reduce(
      (acc, p, i) => (i === 0 ? `M${p.x} ${p.y}` : `${acc} C${pts[i - 1].x} ${pts[i - 1].y + STEP / 2}, ${p.x} ${p.y - STEP / 2}, ${p.x} ${p.y}`),
      '',
    )
    // The gold line runs through the unbroken run of finished episodes from the top of the part.
    let run = 0
    while (run < eps.length && progress.completed.includes(eps[run].id)) run++
    const height = pts[pts.length - 1].y + 56

    return (
      <section key={part.id} id={part.id} className={`part ${partDone === eps.length ? 'part--done' : ''}`} aria-label={`Part ${part.number}: ${part.title}`}>
        <header className="part-head">
          <span className="part-emoji">{part.emoji}</span>
          <div className="part-text">
            <small>Part {part.number}</small>
            <strong>{part.title}</strong>
            <span>{partDone === eps.length ? `✓ ${part.outcome.stage}` : part.blurb}</span>
          </div>
          <span className="part-count">{partDone === eps.length ? '✓' : `${partDone}/${eps.length}`}</span>
        </header>

        <div className="path" style={{ height }}>
          <svg className="path-line" viewBox={`0 0 ${W} ${height}`} width={W} height={height} aria-hidden>
            <path d={d} className="path-track" />
            <path d={d} className="path-done" pathLength={eps.length - 1} strokeDasharray={`${Math.max(0, Math.min(run, eps.length - 1))} ${eps.length}`} />
          </svg>
          {eps.map((ep, i) => {
            const isDone = progress.completed.includes(ep.id)
            const isCurrent = current?.id === ep.id
            const locked = !isDone && !isUnlocked(ep.id, progress.completed)
            const off = OFFSETS[i % OFFSETS.length]
            const side = off <= 0 ? 'right' : 'left'
            return (
              <div key={ep.id} ref={isCurrent ? currentRef : undefined} className={`node-wrap node-wrap--${side}`} style={{ left: `calc(50% + ${off}px)`, top: pts[i].y }}>
                <button
                  className={`node ${isDone ? 'node--done' : ''} ${isCurrent ? 'node--current' : ''} ${locked ? 'node--locked' : ''} ${nudge === ep.id ? 'shake' : ''}`}
                  onClick={() => (locked ? tapLocked(ep) : setPeek(ep))}
                  aria-label={`Episode ${ep.number}: ${ep.title}${locked ? ' (locked)' : isDone ? ' (done)' : ''}`}
                >
                  <span className="node-face">{locked ? '🔒' : isDone ? '⭐' : ep.emoji}</span>
                </button>
                <div className={`node-label ${locked ? 'muted' : ''}`} aria-hidden>
                  <small>Episode {ep.number}</small>
                  {ep.title}
                </div>
                {isCurrent && (
                  <div className="node-papi" aria-hidden>
                    <Papi pose={done === 0 ? 'happy' : 'curious'} size={74} />
                  </div>
                )}
                {nudge === ep.id && <div className="nudge">Finish “{eps[i - 1].title}” first 🙂</div>}
              </div>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <div className="screen journey">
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
              Level {level} · <strong>{title}</strong>
            </p>
            <div className="part-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Episodes finished">
              <div className="part-progress-fill" style={{ width: `${(done / total) * 100}%` }} />
            </div>
            <p className="hero-sub">
              {done} of {total} episodes done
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
                {resumeIdx > 0 ? `Pick up where you left off · card ${resumeIdx + 1} of ${current.cards.length}` : `${done === 0 ? 'Start here' : 'Up next'} · Episode ${current.number} · ~${current.minutes} min`}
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
            <em>Hands-on labs: train your own classifier, tune a model's weights, and run a real language model in your browser.</em>
          </span>
        </button>

        <footer className="foot">
          <NotifyForm source="journey_footer" />
          <p className="foot-note">More episodes are on the way. Your progress is saved on this device.</p>
          <button className="btn-link btn-link--muted" onClick={() => (confirmReset ? onReset() : setConfirmReset(true))} onBlur={() => setConfirmReset(false)}>
            {confirmReset ? 'Tap again to erase your progress' : 'Start over'}
          </button>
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
                    onClick={() => document.getElementById(part.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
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
                    <span className="side-part-count">
                      {n}/{part.episodes.length}
                    </span>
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
            <em>Hands-on labs that run right in your browser.</em>
          </span>
        </button>

        <p className="side-tip">
          In an episode, <kbd>Enter</kbd> continues and <kbd>Esc</kbd> leaves.
        </p>
      </aside>

      {peek && (
        <Sheet onClose={() => setPeek(null)} label={`Episode ${peek.number}: ${peek.title}`}>
          <div className="peek">
            <span className="peek-emoji">{peek.emoji}</span>
            <small>
              Episode {peek.number} · ~{peek.minutes} min · {peek.cards.length} cards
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
                      <small>{earned.length === 0 ? 'Up ahead' : left === 0 ? `Part ${part.number} · complete` : `Part ${part.number} · ${earned.length} of ${part.episodes.length}`}</small>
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

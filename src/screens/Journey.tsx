import { useState } from 'react'
import type { Part } from '../content/types'
import { upcomingParts } from '../content/part1'
import { Papi } from '../components/Papi'
import { Logo } from '../components/Art'
import { levelFor, type Progress } from '../state/progress'

type Props = {
  part: Part
  progress: Progress
  onOpen: (episodeId: string) => void
  onReset: () => void
}

const OFFSETS = [0, 70, 0, -70, 0]
const STEP = 132

export function Journey({ part, progress, onOpen, onReset }: Props) {
  const [nudge, setNudge] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const done = part.episodes.filter((e) => progress.completed.includes(e.id)).length
  const currentIdx = part.episodes.findIndex((e) => !progress.completed.includes(e.id))
  const allDone = currentIdx === -1
  const { level, title } = levelFor(done, part.episodes.map((e) => e.reward.title))
  const current = allDone ? null : part.episodes[currentIdx]
  const greeting = progress.name ? `Hi ${progress.name}!` : 'Hi there!'

  // Path through node centres.
  const W = 320
  const pts = part.episodes.map((_, i) => ({ x: W / 2 + OFFSETS[i % OFFSETS.length], y: 56 + i * STEP }))
  const d = pts.reduce(
    (acc, p, i) => (i === 0 ? `M${p.x} ${p.y}` : `${acc} C${pts[i - 1].x} ${pts[i - 1].y + STEP / 2}, ${p.x} ${p.y - STEP / 2}, ${p.x} ${p.y}`),
    '',
  )
  const doneLen = allDone ? part.episodes.length - 1 : currentIdx

  const tapLocked = (id: string) => {
    setNudge(id)
    navigator.vibrate?.([20, 40, 20])
    setTimeout(() => setNudge(null), 1400)
  }

  return (
    <div className="screen journey">
      <header className="topbar">
        <div className="brand">
          <Logo size={26} />
          <span className="wordmark wordmark--sm">Papairo</span>
        </div>
        <div className="stats">
          <span className="stat" title="Day streak">🔥 {progress.streak}</span>
          <span className="stat" title="XP earned">⭐ {progress.xp}</span>
        </div>
      </header>

      <section className="hero">
        <div className="hero-text">
          <p className="hero-hi">{greeting}</p>
          <p className="hero-level">
            Level {level} · <strong>{title}</strong>
          </p>
          <div className="part-progress">
            <div className="part-progress-fill" style={{ width: `${(done / part.episodes.length) * 100}%` }} />
          </div>
          <p className="hero-sub">
            Part {part.number}: {part.title} · {done}/{part.episodes.length} done
          </p>
        </div>
        <Papi pose={allDone ? 'graduation' : done === 0 ? 'happy' : 'proud'} size={allDone ? 150 : 112} />
      </section>

      {current && (
        <button className="continue-card" onClick={() => onOpen(current.id)}>
          <span className="continue-emoji">{current.emoji}</span>
          <span className="continue-text">
            <small>{done === 0 ? 'Start here' : 'Up next'} · Episode {current.number} · ~{current.minutes} min</small>
            <strong>{current.title}</strong>
          </span>
          <span className="continue-go">▶</span>
        </button>
      )}

      <div className="path" style={{ height: pts[pts.length - 1].y + 80 }}>
        <svg className="path-line" viewBox={`0 0 ${W} ${pts[pts.length - 1].y + 80}`} width={W}>
          <path d={d} className="path-track" />
          <path
            d={d}
            className="path-done"
            pathLength={part.episodes.length - 1}
            strokeDasharray={`${doneLen} ${part.episodes.length}`}
          />
        </svg>
        {part.episodes.map((ep, i) => {
          const isDone = progress.completed.includes(ep.id)
          const isCurrent = i === currentIdx
          const locked = !isDone && !isCurrent
          return (
            <div
              key={ep.id}
              className="node-wrap"
              style={{ left: `calc(50% + ${OFFSETS[i % OFFSETS.length]}px)`, top: pts[i].y }}
            >
              {isCurrent && (
                <div className="node-papi">
                  <Papi pose={i === 0 ? 'happy' : 'curious'} size={84} />
                </div>
              )}
              <button
                className={`node ${isDone ? 'node--done' : ''} ${isCurrent ? 'node--current' : ''} ${locked ? 'node--locked' : ''} ${nudge === ep.id ? 'shake' : ''}`}
                onClick={() => (locked ? tapLocked(ep.id) : onOpen(ep.id))}
                aria-label={`Episode ${ep.number}: ${ep.title}${locked ? ' (locked)' : isDone ? ' (done)' : ''}`}
              >
                <span className="node-face">{locked ? '🔒' : isDone ? '⭐' : ep.emoji}</span>
              </button>
              <div className={`node-label ${locked ? 'muted' : ''}`}>
                <small>Ep {ep.number}</small>
                {ep.title}
              </div>
              {nudge === ep.id && <div className="nudge">Finish the one before first 🙂</div>}
            </div>
          )
        })}
      </div>

      <section className="upnext">
        <div className="upnext-card">
          <span className="upnext-emoji">{upcomingParts[0].emoji}</span>
          <div>
            <small>Coming next · Part {upcomingParts[0].number}</small>
            <strong>{upcomingParts[0].title}</strong>
          </div>
          <span className="lock">🔒</span>
        </div>
        <p className="upnext-more">+{upcomingParts.length - 1} more parts on the way</p>
      </section>

      <footer className="foot">
        <button
          className="btn-link btn-link--muted"
          onClick={() => (confirmReset ? onReset() : setConfirmReset(true))}
          onBlur={() => setConfirmReset(false)}
        >
          {confirmReset ? 'Tap again to erase your progress' : 'Start over'}
        </button>
      </footer>
    </div>
  )
}

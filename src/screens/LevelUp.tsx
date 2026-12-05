import { useEffect, useState } from 'react'
import type { Episode, Part } from '../content/types'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'

type Props = {
  part: Part
  episode: Episode
  xpGained: number
  completedCount: number
  name: string
  nextTitle: string | null
  onNext: (() => void) | null
  onHome: () => void
}

export function LevelUp({ part, episode, xpGained, completedCount, name, nextTitle, onNext, onHome }: Props) {
  const [shownXp, setShownXp] = useState(0)
  const partDone = completedCount >= part.episodes.length

  useEffect(() => {
    navigator.vibrate?.([30, 60, 30, 60, 80])
    let n = 0
    const t = setInterval(() => {
      n = Math.min(xpGained, n + Math.ceil(xpGained / 25))
      setShownXp(n)
      if (n >= xpGained) clearInterval(t)
    }, 40)
    return () => clearInterval(t)
  }, [xpGained])

  return (
    <div className="screen levelup">
      <Confetti count={partDone ? 110 : 70} />
      <div className="levelup-rays" aria-hidden />
      <div className="levelup-body">
        <p className="levelup-kicker">{partDone ? 'Part complete!' : 'Episode complete!'}</p>
        <Papi pose={episode.reward.pose} size={partDone ? 230 : 250} motion="jump" />
        <h1 className="levelup-title">
          Level {completedCount + 1}
          <span>{episode.reward.title}</span>
        </h1>
        <p className="levelup-line">
          {name ? `${name}, ` : ''}
          {episode.reward.line.charAt(0).toLowerCase() + episode.reward.line.slice(1)}
        </p>

        <div className="levelup-stats">
          <div className="pill pill--gold">⭐ +{shownXp} XP</div>
          <div className="pill">
            {part.episodes.map((e, i) => (
              <span key={e.id} className={`mini-star ${i < completedCount ? 'on' : ''}`}>
                ★
              </span>
            ))}
          </div>
        </div>

        {partDone && (
          <div className="cert">
            <small>Papairo · Part {part.number} certificate</small>
            <strong>{part.title}</strong>
            <span>{name || 'You'} finished all {part.episodes.length} episodes 🎓</span>
          </div>
        )}

        <div className="levelup-actions">
          {onNext ? (
            <button className="btn btn--primary btn--xl" onClick={onNext}>
              Next episode →
            </button>
          ) : null}
          {onNext && nextTitle ? <p className="levelup-next">Up next: {nextTitle}</p> : null}
          {!onNext ? (
            <button className="btn btn--primary btn--xl" onClick={onHome}>
              Back to my journey
            </button>
          ) : null}
          {onNext && (
            <button className="btn-link" onClick={onHome}>
              Take a break
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

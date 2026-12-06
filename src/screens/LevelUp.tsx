import { useEffect, useState } from 'react'
import type { Episode, Part } from '../content/types'
import { allEpisodes, parts } from '../content'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'
import { liveStreak, type Progress, type Rating } from '../state/progress'
import { track } from '../lib/track'

type Props = {
  part: Part
  episode: Episode
  xpGained: number
  replay: boolean
  progress: Progress
  next: Episode | null
  onRate: (r: Rating) => void
  onNext: (() => void) | null
  onHome: () => void
}

const RATINGS: { id: Rating; emoji: string; label: string }[] = [
  { id: 'meh', emoji: '😕', label: 'Confusing' },
  { id: 'good', emoji: '🙂', label: 'Good' },
  { id: 'love', emoji: '🤩', label: 'Loved it' },
]

export function LevelUp({ part, episode, xpGained, replay, progress, next, onRate, onNext, onHome }: Props) {
  const [shownXp, setShownXp] = useState(0)
  const [shared, setShared] = useState(false)
  const completedCount = progress.completed.length
  const partCount = part.episodes.filter((e) => progress.completed.includes(e.id)).length
  const partDone = !replay && partCount >= part.episodes.length && part.episodes[part.episodes.length - 1].id === episode.id
  const allDone = completedCount >= allEpisodes.length
  const streak = liveStreak(progress)
  const rating = progress.ratings[episode.id]
  const name = progress.name

  useEffect(() => {
    if (replay) return
    navigator.vibrate?.([30, 60, 30, 60, 80])
    let n = 0
    const t = setInterval(() => {
      n = Math.min(xpGained, n + Math.ceil(xpGained / 25))
      setShownXp(n)
      if (n >= xpGained) clearInterval(t)
    }, 40)
    return () => clearInterval(t)
  }, [xpGained, replay])

  const share = async () => {
    const text = partDone
      ? `I just finished “${part.title}” on Papairo. ${part.outcome.stage.replace(/^You /, 'I ')} now. Bite-sized AI lessons you can play in a minute.`
      : `I'm learning how AI works on Papairo, one bite-sized episode at a time.`
    const url = location.origin + location.pathname
    track('share', { episode: episode.id })
    try {
      if (navigator.share) await navigator.share({ title: 'Papairo', text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setShared(true)
      }
    } catch {
      /* share sheet dismissed */
    }
  }

  return (
    <div className="screen levelup">
      {!replay && <Confetti count={partDone ? 110 : 70} />}
      {!replay && <div className="levelup-rays" aria-hidden />}
      <div className="levelup-body">
        <p className="levelup-kicker">{replay ? 'Practice complete' : allDone ? 'Journey complete!' : partDone ? `Part ${part.number} complete!` : 'Episode complete!'}</p>
        {replay ? (
          <Papi pose="proud" size={200} motion="pop" animated />
        ) : partDone ? (
          <Papi pose="graduation" size={180} motion="jump" />
        ) : (
          <Papi pose="level-up" size={300} motion="pop" animated />
        )}
        <h1 className="levelup-title">
          {replay ? 'Nicely revised' : `Level ${completedCount + 1}`}
          <span>{replay ? episode.title : episode.reward.title}</span>
        </h1>
        <p className="levelup-line">
          {replay ? 'Going over it again is how it sticks.' : `${name ? `${name}, ` : ''}${name ? episode.reward.line.charAt(0).toLowerCase() + episode.reward.line.slice(1) : episode.reward.line}`}
        </p>

        {!replay && !partDone && (
          <div className="cando">
            <small>You can now</small>
            <strong>{episode.canDo}</strong>
          </div>
        )}

        {!replay && (
          <div className="levelup-stats">
            <div className="pill pill--gold">⭐ +{shownXp} XP</div>
            {streak > 0 && <div className="pill">🔥 {streak} day{streak === 1 ? '' : 's'}</div>}
            <div className="pill" aria-label={`${partCount} of ${part.episodes.length} in this part`}>
              {part.episodes.map((e) => (
                <span key={e.id} className={`mini-star ${progress.completed.includes(e.id) ? 'on' : ''}`}>
                  ★
                </span>
              ))}
            </div>
          </div>
        )}

        {partDone && (
          <div className="cert">
            <small>Part {part.number} of {parts.length} done · where you are now</small>
            <strong>{part.outcome.stage}</strong>
            <span>{name ? `${name}, you` : 'You'} can now:</span>
            <ul className="cando-list">
              {part.outcome.youCan.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        {!replay && (
          <div className="rate">
            <p>{rating ? 'Thanks for telling us! 💜' : 'How was this episode?'}</p>
            <div className="rate-row">
              {RATINGS.map((r) => (
                <button key={r.id} className={`rate-btn ${rating === r.id ? 'on' : ''}`} onClick={() => onRate(r.id)} aria-pressed={rating === r.id}>
                  <span>{r.emoji}</span>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="levelup-actions">
          {onNext && next ? (
            <>
              <button className="btn btn--primary btn--xl" onClick={onNext}>
                Next episode →
              </button>
              <p className="levelup-next">
                Up next: {next.title} · ~{next.minutes} min
              </p>
            </>
          ) : (
            <button className="btn btn--primary btn--xl" onClick={onHome}>
              Back to my journey
            </button>
          )}
          <div className="levelup-links">
            {onNext && (
              <button className="btn-link" onClick={onHome}>
                Take a break
              </button>
            )}
            {(partDone || allDone) && (
              <button className="btn-link" onClick={share}>
                {shared ? 'Link copied ✓' : 'Share 🎉'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

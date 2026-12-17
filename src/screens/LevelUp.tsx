import { useEffect, useState } from 'react'
import type { Episode, Part } from '../content/types'
import { mainEpisodes, mainParts, partLabel } from '../content'
import type { LabMeta } from '../build/labs'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'
import { NotifyForm } from '../components/NotifyForm'
import { levelFor, liveStreak, rankedUp, type Progress, type Rating } from '../state/progress'
import { track } from '../lib/track'

type Props = {
  part: Part
  episode: Episode
  xpGained: number
  replay: boolean
  progress: Progress
  next: Episode | null
  onRate: (r: Rating) => void
  onLike: (picked: string[]) => void
  /** A hands-on lab that puts this episode into practice, offered before the next episode. */
  lab: LabMeta | null
  onLab: (labId: string) => void
  onName: (name: string) => void
  onNext: (() => void) | null
  onHome: () => void
  /** Play this part's boss round. Offered once the part is complete. */
  onBoss: (() => void) | null
}

const RATINGS: { id: Rating; emoji: string; label: string }[] = [
  { id: 'meh', emoji: '😕', label: 'Confusing' },
  { id: 'good', emoji: '🙂', label: 'Good' },
  { id: 'love', emoji: '🤩', label: 'Loved it' },
]

/** "What are you liking so far?": asked once, from the second finished episode on. Pick any. */
export const LIKES: { id: string; emoji: string; label: string }[] = [
  { id: 'simple', emoji: '💡', label: 'Simple explanations' },
  { id: 'short', emoji: '⏱️', label: 'Short episodes' },
  { id: 'design', emoji: '🎨', label: 'Fun design' },
  { id: 'practice', emoji: '🎯', label: 'Quizzes and practice' },
]

/** Finished episodes before each one-time ask. Asked after the learner has had a few wins, not on the first screen they see. */
const SIGNUP_AFTER = 4
const LIKES_AFTER = 5

export function LevelUp({ part, episode, xpGained, replay, progress, next, lab, onLab, onName, onRate, onLike, onNext, onHome, onBoss }: Props) {
  const [picked, setPicked] = useState<string[]>([])
  // Decided once when the screen opens, so the question stays up to say thanks after it is answered.
  const [askLikes] = useState(() => !replay && progress.completed.length >= LIKES_AFTER && progress.likes === null)
  const askSignup = !replay && !askLikes && progress.completed.length === SIGNUP_AFTER
  const [shownXp, setShownXp] = useState(0)
  const [shared, setShared] = useState(false)
  const completedCount = progress.completed.length
  const partCount = part.episodes.filter((e) => progress.completed.includes(e.id)).length
  const partDone = !replay && partCount >= part.episodes.length && part.episodes[part.episodes.length - 1].id === episode.id
  const allDone = mainEpisodes.every((e) => progress.completed.includes(e.id))
  // The big celebration is kept for real milestones: a new rank, a finished part, the whole journey.
  const rankUp = !replay && rankedUp(completedCount)
  const big = partDone || rankUp || allDone
  const [askName] = useState(() => !replay && !progress.name && completedCount === 1)
  const [nameDraft, setNameDraft] = useState('')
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
      {!replay && <Confetti count={partDone ? 110 : big ? 70 : 22} />}
      {!replay && big && <div className="levelup-rays" aria-hidden />}
      <div className="levelup-body">
        <p className="levelup-kicker">{replay ? 'Practice complete' : allDone ? 'Journey complete!' : partDone ? `${partLabel(part)} complete!` : rankUp ? 'New rank!' : 'Episode complete'}</p>
        {replay ? (
          <Papi pose="proud" size={200} motion="pop" animated />
        ) : partDone ? (
          <Papi pose="graduation" size={180} motion="jump" />
        ) : rankUp ? (
          <Papi pose="level-up" size={280} motion="pop" animated />
        ) : (
          <Papi pose="proud" size={150} motion="pop" animated />
        )}
        <h1 className={`levelup-title ${big ? '' : 'levelup-title--small'}`}>
          {replay ? 'Nicely revised' : rankUp ? `You are now` : 'Nice one!'}
          <span>{replay ? episode.title : rankUp ? levelFor(completedCount).title : episode.reward.title}</span>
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
            <small>{part.optional ? 'Deep dive done' : `${partLabel(part)} of ${mainParts.length} done`} · where you are now</small>
            <strong>{part.outcome.stage}</strong>
            <span>{name ? `${name}, you` : 'You'} can now:</span>
            <ul className="cando-list">
              {part.outcome.youCan.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {onBoss && (
              <button className="btn btn--gold boss-offer" onClick={onBoss}>
                ⚔️ Take on the Part {part.number} boss round
              </button>
            )}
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

        {askLikes && (
          <div className="likes">
            <p>{progress.likes ? 'Thanks, that helps us a lot! 💜' : 'What are you liking so far? Pick any.'}</p>
            <div className="likes-row">
              {LIKES.map((l) => {
                const on = (progress.likes ?? picked).includes(l.id)
                return (
                  <button
                    key={l.id}
                    className={`likes-btn ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    disabled={progress.likes !== null}
                    onClick={() => setPicked((p) => (p.includes(l.id) ? p.filter((x) => x !== l.id) : [...p, l.id]))}
                  >
                    <span>{l.emoji}</span>
                    {l.label}
                  </button>
                )
              })}
            </div>
            {progress.likes === null && picked.length > 0 && (
              <button className="btn btn--gold likes-send" onClick={() => onLike(picked)}>
                Send
              </button>
            )}
          </div>
        )}

        {askName && (
          <form
            className="levelup-name"
            onSubmit={(e) => {
              e.preventDefault()
              if (nameDraft.trim()) onName(nameDraft)
            }}
          >
            {progress.name ? (
              <p>Nice to meet you, {progress.name}! 💜</p>
            ) : (
              <>
                <label htmlFor="papi-name">What should Papi call you?</label>
                <div className="levelup-name-row">
                  <input
                    id="papi-name"
                    className="name-input"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
                    placeholder="Your first name (optional)"
                    autoComplete="given-name"
                    enterKeyHint="done"
                  />
                  <button className="btn btn--gold" type="submit" disabled={!nameDraft.trim()}>
                    Save
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {askSignup && (
          <div className="levelup-signup">
            <NotifyForm
              source="signup_episode_4"
              title="Sign up free to get new episodes first"
              button="Sign up"
              note="Optional. Just your email, no password, no spam."
              done="📬 You're signed up. We'll email you when new episodes and labs open."
            />
          </div>
        )}

        <div className="levelup-actions">
          {lab ? (
            <>
              <button className="btn btn--gold btn--xl levelup-lab" onClick={() => onLab(lab.id)}>
                🛠️ Try it for real · ~{lab.minutes ?? 4} min
              </button>
              <p className="levelup-next">
                Lab: <strong>{lab.title}</strong>. {lab.tagline}
              </p>
              {onNext && next && (
                <button className="btn-link" onClick={onNext}>
                  Skip for now: next episode →
                </button>
              )}
            </>
          ) : onNext && next ? (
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

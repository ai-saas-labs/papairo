import { useCallback, useEffect, useRef, useState } from 'react'
import type { Card, Episode } from '../content/types'
import * as C from '../cards/Cards'
import * as L from '../cards/LiveCards'
import type { Tone } from '../cards/Cards'
import { track } from '../lib/track'
import { partLabel, partOf } from '../content'

const INTERACTIVE: Card['type'][] = ['choice', 'multi', 'sort', 'order', 'train', 'tryModel', 'slider', 'tokens', 'predict', 'match', 'chat']

type Props = {
  episode: Episode
  /** Already finished once: practice only, no new XP. */
  replay: boolean
  startAt: number
  startXp: number
  onExit: (cardIdx: number, xp: number) => void
  onFinish: (xp: number) => void
}

export function Lesson({ episode, replay, startAt, startXp, onExit, onFinish }: Props) {
  const [idx, setIdx] = useState(startAt)
  /** The furthest card reached. Cards before it are already passed, so they can be flipped through freely. */
  const [furthest, setFurthest] = useState(startAt)
  const [ready, setReady] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: Tone; text: string } | null>(null)
  const [xp, setXp] = useState(startXp)
  const [gain, setGain] = useState<number | null>(null)
  const [action, setActionState] = useState<{ label: string; run: () => void; disabled?: boolean } | null>(null)
  const setAction = useCallback((a: typeof action) => setActionState(a), [])
  const paid = useRef(new Set<number>())
  const slips = useRef(0)

  const card = episode.cards[idx]
  const last = idx === episode.cards.length - 1
  const passed = idx < furthest

  const done = useCallback(
    (clean: boolean) => {
      setReady(true)
      if (INTERACTIVE.includes(card.type) && idx >= furthest && !paid.current.has(idx)) {
        paid.current.add(idx)
        const g = clean ? 10 : 5
        setXp((x) => x + g)
        if (!replay) {
          setGain(g)
          setTimeout(() => setGain(null), 1100)
        }
        track('card_done', { episode: episode.id, card: idx + 1, type: card.type, clean, slips: slips.current })
      }
    },
    [card, idx, furthest, replay, episode.id],
  )
  const say = useCallback((tone: Tone, text: string) => setFeedback({ tone, text }), [])
  const slip = useCallback(() => {
    slips.current += 1
  }, [])

  const go = (to: number) => {
    setIdx(to)
    setReady(false)
    setFeedback(null)
    setActionState(null)
    slips.current = 0
  }
  const canNext = ready || passed
  const next = () => {
    if (!canNext) return
    if (last) return onFinish(xp + 20)
    setFurthest((f) => Math.max(f, idx + 1))
    go(idx + 1)
  }
  const back = () => idx > 0 && go(idx - 1)

  // Keyboard: Enter moves on, ← goes back, Esc leaves.
  const keys = useRef({ next, back, exit: () => onExit(Math.max(idx, furthest), xp), action, canNext })
  keys.current = { next, back, exit: () => onExit(Math.max(idx, furthest), xp), action, canNext }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current
      const el = e.target as HTMLElement
      if (e.key === 'Enter' && el.tagName !== 'BUTTON') {
        if (k.canNext) k.next()
        else if (k.action && !k.action.disabled) k.action.run()
      } else if (e.key === 'ArrowLeft' && el.tagName !== 'INPUT') k.back()
      else if (e.key === 'Escape') k.exit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const props = { done, say, slip, setAction }
  const view = (() => {
    switch (card.type) {
      case 'talk': return <C.TalkCard card={card} {...props} />
      case 'choice': return <C.ChoiceCard card={card} {...props} />
      case 'reveal': return <C.RevealCard card={card} {...props} />
      case 'insight': return <C.InsightCard card={card} {...props} />
      case 'multi': return <C.MultiCard card={card} {...props} />
      case 'sort': return <C.SortCard card={card} {...props} />
      case 'order': return <C.OrderCard card={card} {...props} />
      case 'train': return <C.TrainCard card={card} {...props} />
      case 'tryModel': return <C.TryModelCard card={card} {...props} />
      case 'slider': return <C.SliderCard card={card} {...props} />
      case 'tokens': return <C.TokensCard card={card} {...props} />
      case 'predict': return <C.PredictCard card={card} {...props} />
      case 'match': return <C.MatchCard card={card} {...props} />
      case 'chat': return <C.ChatCard card={card} {...props} />
      case 'recap': return <C.RecapCard card={card} {...props} />
      case 'liveWriter': return <L.LiveWriterCard card={card} {...props} />
      case 'doodle': return <L.DoodleCard card={card} {...props} />
      case 'liveTrain': return <L.LiveTrainCard card={card} {...props} />
    }
  })()

  const label = last ? 'Finish ✨' : feedback?.tone === 'good' ? 'Continue' : 'Next'

  return (
    <div className="screen lesson">
      <header className="lesson-top">
        <button className="icon-btn" onClick={() => onExit(Math.max(idx, furthest), xp)} aria-label="Leave episode. Your spot is saved.">
          ✕
        </button>
        <button className="icon-btn" onClick={back} disabled={idx === 0} aria-label="Previous card">
          ‹
        </button>
        <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={episode.cards.length} aria-valuenow={idx + 1} aria-label={`Card ${idx + 1} of ${episode.cards.length}`}>
          {episode.cards.map((_, i) => (
            <span key={i} className={`step ${i < idx ? 'done' : i === idx ? 'now' : i <= furthest ? 'seen' : ''}`} />
          ))}
        </div>
        {replay ? (
          <span className="xp-chip xp-chip--practice">Practice</span>
        ) : (
          <span className="xp-chip">
            ⭐ {xp}
            {gain && <span className="xp-pop">+{gain}</span>}
          </span>
        )}
      </header>

      <p className="lesson-title">
        {/* Master deep dives sit outside the Learn parts, so they keep their episode number. */}
        {partOf(episode.id) ? partLabel(partOf(episode.id)) : `Episode ${episode.number}`} · {episode.title}
      </p>

      <main className="stage">
        <div key={idx} className="card-shell enter">
          {view}
        </div>
      </main>

      <footer className={`lesson-foot ${feedback ? `tone-${feedback.tone}` : ''}`}>
        {feedback && (
          <div key={feedback.text} className="feedback" role="status">
            <span className="feedback-icon">{feedback.tone === 'good' ? '🎉' : feedback.tone === 'try' ? '🤔' : '💡'}</span>
            <p>{feedback.text}</p>
          </div>
        )}
        {canNext && !feedback && (
          <p className="foot-hint" aria-hidden>
            Press <kbd>Enter</kbd> to {last ? 'finish' : 'continue'}
          </p>
        )}
        {!canNext && action ? (
          <button className="btn btn--xl btn--gold" onClick={action.run} disabled={action.disabled}>
            {action.label}
          </button>
        ) : (
          <button className={`btn btn--xl ${canNext ? 'btn--primary' : 'btn--disabled'} ${ready ? 'pulse-once' : ''}`} onClick={next} disabled={!canNext}>
            {canNext ? label : 'Your turn 👆'}
          </button>
        )}
      </footer>
    </div>
  )
}

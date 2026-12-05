import { useCallback, useState } from 'react'
import type { Card, Episode } from '../content/types'
import * as C from '../cards/Cards'
import type { Tone } from '../cards/Cards'

const INTERACTIVE: Card['type'][] = ['choice', 'multi', 'sort', 'order', 'train', 'tryModel']

type Props = {
  episode: Episode
  onExit: () => void
  onFinish: (xp: number) => void
}

export function Lesson({ episode, onExit, onFinish }: Props) {
  const [idx, setIdx] = useState(0)
  const [ready, setReady] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: Tone; text: string } | null>(null)
  const [xp, setXp] = useState(0)
  const [gain, setGain] = useState<number | null>(null)
  const [action, setActionState] = useState<{ label: string; run: () => void; disabled?: boolean } | null>(null)
  const setAction = useCallback((a: typeof action) => setActionState(a), [])

  const card = episode.cards[idx]
  const last = idx === episode.cards.length - 1

  const done = useCallback(
    (clean: boolean) => {
      setReady(true)
      if (INTERACTIVE.includes(card.type)) {
        const g = clean ? 10 : 5
        setXp((x) => x + g)
        setGain(g)
        setTimeout(() => setGain(null), 1100)
      }
    },
    [card],
  )
  const say = useCallback((tone: Tone, text: string) => setFeedback({ tone, text }), [])
  const slip = useCallback(() => {}, [])

  const next = () => {
    if (!ready) return
    if (last) return onFinish(xp + 20)
    setIdx((i) => i + 1)
    setReady(false)
    setFeedback(null)
    setActionState(null)
  }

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
      case 'recap': return <C.RecapCard card={card} {...props} />
    }
  })()

  const label = last ? 'Finish ✨' : feedback?.tone === 'good' ? 'Continue' : 'Next'

  return (
    <div className="screen lesson">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onExit} aria-label="Back to journey">
          ✕
        </button>
        <div className="steps" aria-label={`Step ${idx + 1} of ${episode.cards.length}`}>
          {episode.cards.map((_, i) => (
            <span key={i} className={`step ${i < idx ? 'done' : i === idx ? 'now' : ''}`} />
          ))}
        </div>
        <span className="xp-chip">
          ⭐ {xp}
          {gain && <span className="xp-pop">+{gain}</span>}
        </span>
      </header>

      <p className="lesson-title">
        Episode {episode.number} · {episode.title}
      </p>

      <main className="stage">
        <div key={idx} className="card-shell enter">
          {view}
        </div>
      </main>

      <footer className={`lesson-foot ${feedback ? `tone-${feedback.tone}` : ''}`}>
        {feedback && (
          <div key={feedback.text} className="feedback">
            <span className="feedback-icon">{feedback.tone === 'good' ? '🎉' : feedback.tone === 'try' ? '🤔' : '💡'}</span>
            <p>{feedback.text}</p>
          </div>
        )}
        {!ready && action ? (
          <button className="btn btn--xl btn--gold" onClick={action.run} disabled={action.disabled}>
            {action.label}
          </button>
        ) : (
          <button className={`btn btn--xl ${ready ? 'btn--primary pulse-once' : 'btn--disabled'}`} onClick={next} disabled={!ready}>
            {ready ? label : 'Your turn 👆'}
          </button>
        )}
      </footer>
    </div>
  )
}

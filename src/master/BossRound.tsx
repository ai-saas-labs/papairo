import { useEffect, useMemo, useRef, useState } from 'react'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'
import { parts } from '../content'
import { HEARTS, type Boss, type BossOption } from './bosses'
import { Stars } from './MasterHub'

type Props = {
  boss: Boss
  /** Best stars before this run, 0 if never cleared. */
  best: number
  xpPerStar: number
  onExit: (at: 'intro' | 'play' | 'result', round: number) => void
  onStart: () => void
  /** Called once per run, when it ends. stars is 0 when the boss won. */
  onEnd: (stars: number, missed: number[]) => void
}

type Phase = 'intro' | 'play' | 'result'

const buzz = (ms: number | number[]) => navigator.vibrate?.(ms)

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function BossRound({ boss, best, xpPerStar, onExit, onStart, onEnd }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [run, setRun] = useState(0)
  const [idx, setIdx] = useState(0)
  const [hearts, setHearts] = useState(HEARTS)
  const [picked, setPicked] = useState<BossOption | null>(null)
  const [missed, setMissed] = useState<number[]>([])
  const part = parts.find((p) => p.id === boss.partId)!

  // Fresh option order for every round of every run, so the answer is never in a fixed spot.
  const order = useMemo(() => boss.rounds.map((r) => shuffle(r.options)), [boss, run])
  const round = boss.rounds[idx]
  const options = order[idx]
  const last = idx === boss.rounds.length - 1
  const won = hearts > 0
  const stars = phase === 'result' && won ? hearts : 0

  const start = () => {
    setRun((r) => r + 1)
    setIdx(0)
    setHearts(HEARTS)
    setPicked(null)
    setMissed([])
    setPhase('play')
    onStart()
  }

  const pick = (o: BossOption) => {
    if (picked) return
    setPicked(o)
    if (o.correct) buzz(30)
    else {
      buzz([20, 40, 20])
      setHearts((h) => h - 1)
      setMissed((m) => [...m, idx])
    }
  }

  const next = () => {
    if (!picked) return
    if (hearts === 0 || last) {
      setPhase('result')
      onEnd(hearts > 0 ? hearts : 0, missed)
      return
    }
    setIdx((i) => i + 1)
    setPicked(null)
  }

  // Keyboard: 1 to 4 pick, Enter moves on, Esc leaves.
  const keys = useRef({ pick, next, options, phase, start, exit: () => onExit(phase, idx) })
  keys.current = { pick, next, options, phase, start, exit: () => onExit(phase, idx) }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current
      if (e.key === 'Escape') return k.exit()
      if ((e.target as HTMLElement).tagName === 'BUTTON' && e.key === 'Enter') return
      if (k.phase === 'intro' && e.key === 'Enter') return k.start()
      if (k.phase !== 'play') return
      const n = Number(e.key)
      if (n >= 1 && n <= k.options.length) k.pick(k.options[n - 1])
      else if (e.key === 'Enter') k.next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [phase, idx])

  const heartsView = (
    <span className="boss-hearts" aria-label={`${hearts} of ${HEARTS} hearts left`}>
      {Array.from({ length: HEARTS }, (_, i) => (
        <i key={i} className={i < hearts ? 'on' : 'lost'}>
          {i < hearts ? '❤️' : '🤍'}
        </i>
      ))}
    </span>
  )

  if (phase === 'intro')
    return (
      <div className="screen master boss boss--intro">
        <header className="lesson-top">
          <button className="icon-btn" onClick={() => onExit('intro', 0)} aria-label="Back to Master">
            ✕
          </button>
          <p className="prelab-kicker">Boss round · Part {part.number}</p>
          <span className="icon-btn" aria-hidden />
        </header>
        <main className="boss-intro">
          <span className="boss-emoji">{boss.emoji}</span>
          <h1>{boss.title}</h1>
          {best > 0 && (
            <p className="boss-best">
              Your best: <Stars n={best} />
            </p>
          )}
          <div className="boss-brief">
            <p className="prelab-label">You are the {boss.role}</p>
            <p>{boss.setup}</p>
          </div>
          <ul className="boss-rules">
            <li>
              <span>⚔️</span>
              {boss.rounds.length} tough calls, straight from the job
            </li>
            <li>
              <span>❤️</span>
              {HEARTS} hearts. A wrong call costs one, and you see why
            </li>
            <li>
              <span>★</span>
              Hearts left at the end become stars, worth {xpPerStar} XP each
            </li>
          </ul>
        </main>
        <footer className="lesson-foot">
          <button className="btn btn--xl btn--gold" onClick={start}>
            {best ? 'Play again ⚔️' : 'Start the boss round ⚔️'}
          </button>
        </footer>
      </div>
    )

  if (phase === 'result') {
    const newStars = Math.max(0, stars - best)
    return (
      <div className="screen master boss boss--result">
        {won && <Confetti count={stars === HEARTS ? 110 : 70} />}
        <main className="boss-result">
          <Papi pose={won ? (stars === HEARTS ? 'graduation' : 'proud') : 'oops'} size={170} motion={won ? 'jump' : 'pop'} />
          <p className="levelup-kicker">{won ? 'Boss cleared!' : 'The boss won this time'}</p>
          <h1>{won ? (stars === HEARTS ? 'Flawless.' : stars === 2 ? 'Strong work.' : 'You made it through.') : 'So close.'}</h1>
          {won ? (
            <>
              <Stars n={stars} />
              <p className="boss-proves">You can {boss.proves}.</p>
              {newStars > 0 ? <p className="boss-xp">+{newStars * xpPerStar} XP</p> : best > 0 && <p className="boss-xp boss-xp--muted">Best stays at {best} ★</p>}
            </>
          ) : (
            <p className="boss-proves">Every miss below shows the right call. Read them, then try again: the options shuffle each time.</p>
          )}

          {missed.length > 0 && (
            <section className="boss-review">
              <h2>{won ? 'Calls to remember' : 'What tripped you up'}</h2>
              {missed.map((i) => {
                const r = boss.rounds[i]
                const right = r.options.find((o) => o.correct)!
                return (
                  <div key={i} className="boss-review-item">
                    <small>{r.prompt}</small>
                    <strong>✅ {right.label}</strong>
                    <p>{right.why}</p>
                  </div>
                )
              })}
            </section>
          )}
        </main>
        <footer className="lesson-foot boss-result-foot">
          <button className={`btn btn--xl ${won ? 'btn--primary' : 'btn--gold'}`} onClick={won ? () => onExit('result', idx) : start}>
            {won ? 'Back to Master' : 'Try again ⚔️'}
          </button>
          <button className="btn-link" onClick={won ? start : () => onExit('result', idx)}>
            {won ? (stars < HEARTS ? 'Go again for 3 stars' : 'Play again') : 'Back to Master'}
          </button>
        </footer>
      </div>
    )
  }

  const tone = picked ? (picked.correct ? 'good' : 'try') : null
  return (
    <div className="screen master boss boss--play">
      <header className="lesson-top">
        <button className="icon-btn" onClick={() => onExit('play', idx)} aria-label="Leave the boss round">
          ✕
        </button>
        <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={boss.rounds.length} aria-valuenow={idx + 1} aria-label={`Round ${idx + 1} of ${boss.rounds.length}`}>
          {boss.rounds.map((_, i) => (
            <span key={i} className={`step ${missed.includes(i) ? 'miss' : i < idx || (i === idx && picked) ? 'done' : i === idx ? 'now' : ''}`} />
          ))}
        </div>
        {heartsView}
      </header>
      <p className="lesson-title">
        {boss.emoji} {boss.title} · round {idx + 1} of {boss.rounds.length}
      </p>

      <main className="stage">
        <div key={`${run}-${idx}`} className="card-shell enter">
          <div className="boss-situation">
            <span className="boss-kind">{round.kind}</span>
            <p>{round.situation}</p>
          </div>
          <h2 className="prompt">{round.prompt}</h2>
          <div className="options options--3">
            {options.map((o, i) => {
              const state = picked ? (o.correct ? 'right' : o === picked ? 'wrong' : 'dim') : ''
              return (
                <button key={o.label} className={`option ${state}`} onClick={() => pick(o)} disabled={!!picked}>
                  <span className="option-key" aria-hidden>
                    {i + 1}
                  </span>
                  <span>{o.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </main>

      <footer className={`lesson-foot ${tone ? `tone-${tone}` : ''}`}>
        {picked && (
          <div key={picked.label} className="feedback" role="status">
            <span className="feedback-icon">{picked.correct ? '🎯' : hearts === 0 ? '💔' : '🩹'}</span>
            <p>
              {!picked.correct && <strong>{hearts === 0 ? 'Out of hearts. ' : 'Lost a heart. '}</strong>}
              {picked.why}
              {!picked.correct && ` Best call: ${options.find((o) => o.correct)!.label}.`}
            </p>
          </div>
        )}
        <button className={`btn btn--xl ${picked ? 'btn--primary' : 'btn--disabled'}`} onClick={next} disabled={!picked}>
          {!picked ? 'Make your call 👆' : hearts === 0 ? 'See how it went' : last ? 'Finish ⚔️' : 'Next round'}
        </button>
      </footer>
    </div>
  )
}

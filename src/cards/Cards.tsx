import { useEffect, useMemo, useState } from 'react'
import type { Card } from '../content/types'
import { Papi } from '../components/Papi'
import { VisualView } from '../components/Art'

export type Tone = 'good' | 'try' | 'info'

export type CardProps<T extends Card['type']> = {
  card: Extract<Card, { type: T }>
  /** The card is finished; the learner may continue. */
  done: (cleanRun: boolean) => void
  /** Show a feedback sheet above the Continue button. */
  say: (tone: Tone, text: string) => void
  /** Count a mistake on this card. */
  slip: () => void
  /** Put a card action (like "Show more" or "Check") on the big footer button. */
  setAction: (a: { label: string; run: () => void; disabled?: boolean } | null) => void
}

const buzz = (ms: number | number[]) => navigator.vibrate?.(ms)

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function TalkCard({ card, done }: CardProps<'talk'>) {
  useEffect(() => done(true), [done])
  return (
    <div className="card-talk">
      <Papi pose={card.pose ?? 'happy'} size={200} motion="pop" />
      <div className="bubble">
        <p className="bubble-main">{card.text}</p>
        {card.sub && <p className="bubble-sub">{card.sub}</p>}
      </div>
      {card.visual && <VisualView visual={card.visual} />}
    </div>
  )
}

export function ChoiceCard({ card, done, say, slip }: CardProps<'choice'>) {
  const [picked, setPicked] = useState<number[]>([])
  const [won, setWon] = useState(false)
  const pick = (i: number) => {
    if (won || picked.includes(i)) return
    const o = card.options[i]
    setPicked((p) => [...p, i])
    if (o.correct) {
      setWon(true)
      buzz(30)
      say('good', o.feedback)
      done(picked.length === 0)
    } else {
      buzz([20, 40, 20])
      slip()
      say('try', o.feedback)
    }
  }
  return (
    <div className="card-q">
      {card.visual && <VisualView visual={card.visual} />}
      <h2 className="prompt">{card.prompt}</h2>
      <div className={`options ${card.options.length > 2 || card.options.some((o) => o.label.length > 16) ? 'options--3' : ''}`}>
        {card.options.map((o, i) => {
          const state = picked.includes(i) ? (o.correct ? 'right' : 'wrong') : won ? 'dim' : ''
          return (
            <button key={i} className={`option ${state}`} onClick={() => pick(i)} disabled={won || picked.includes(i)}>
              {o.emoji && <span className="option-emoji">{o.emoji}</span>}
              <span>{o.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function RevealCard({ card, done, setAction }: CardProps<'reveal'>) {
  const [shown, setShown] = useState(1)
  const all = shown >= card.items.length
  useEffect(() => {
    if (all) {
      setAction(null)
      done(true)
    } else setAction({ label: 'Show more 👀', run: () => setShown((s) => s + 1) })
  }, [all, done, setAction])
  return (
    <div className="card-reveal" onClick={() => !all && setShown((s) => s + 1)}>
      <h2 className="prompt">{card.title}</h2>
      <ul className="reveal-list">
        {card.items.slice(0, shown).map((it, i) => (
          <li key={i} className="reveal-item" style={{ animationDelay: '0s' }}>
            <span className="reveal-emoji">{it.emoji}</span>
            <span>{it.text}</span>
          </li>
        ))}
      </ul>
      {!all && <p className="tap-hint">{card.items.length - shown} more to unfold…</p>}
      {all && card.outro && <p className="outro">{card.outro}</p>}
    </div>
  )
}

export function InsightCard({ card, done }: CardProps<'insight'>) {
  useEffect(() => done(true), [done])
  return (
    <div className="card-insight">
      <div className="insight">
        <span className="insight-tag">{card.tag}</span>
        <div className="insight-emoji">{card.emoji}</div>
        <h2>{card.title}</h2>
        <p>{card.text}</p>
        <div className="fold-corner" aria-hidden />
      </div>
    </div>
  )
}

export function MultiCard({ card, done, say, slip, setAction }: CardProps<'multi'>) {
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [checked, setChecked] = useState(false)
  const [misses, setMisses] = useState(0)
  const toggle = (i: number) => {
    if (checked) return
    setSel((s) => {
      const n = new Set(s)
      n.has(i) ? n.delete(i) : n.add(i)
      return n
    })
  }
  const check = () => {
    const ok = card.options.every((o, i) => o.correct === sel.has(i))
    if (ok) {
      setChecked(true)
      buzz(30)
      say('good', card.feedback)
      done(misses === 0)
    } else {
      setMisses((m) => m + 1)
      slip()
      buzz([20, 40, 20])
      say('try', 'Not quite. Which ones need to recognize, understand or predict something?')
    }
  }
  useEffect(() => {
    setAction(checked ? null : { label: 'Check', run: check, disabled: sel.size === 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, sel, misses])
  return (
    <div className="card-q">
      <h2 className="prompt">{card.prompt}</h2>
      <div className="tiles">
        {card.options.map((o, i) => (
          <button
            key={i}
            className={`tile ${sel.has(i) ? 'on' : ''} ${checked ? (o.correct ? 'right' : 'dim') : ''}`}
            onClick={() => toggle(i)}
          >
            <span className="tile-emoji">{o.emoji}</span>
            <span>{o.label}</span>
            <span className="tile-check">✓</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function SortCard({ card, done, say, slip }: CardProps<'sort'>) {
  const items = useMemo(() => shuffle(card.items), [card])
  const [i, setI] = useState(0)
  const [miss, setMiss] = useState(0)
  const [wrongBucket, setWrongBucket] = useState<string | null>(null)
  const [placed, setPlaced] = useState<Record<string, number>>({})
  const cur = items[i]
  const drop = (b: string) => {
    if (!cur) return
    if (b === cur.bucket) {
      buzz(25)
      setPlaced((p) => ({ ...p, [b]: (p[b] ?? 0) + 1 }))
      setWrongBucket(null)
      const last = i + 1 >= items.length
      say(last ? 'good' : 'info', `${cur.emoji} ${cur.why}`)
      setI(i + 1)
      if (last) done(miss === 0)
    } else {
      buzz([20, 40, 20])
      setMiss((m) => m + 1)
      slip()
      setWrongBucket(b)
      say('try', 'Hmm, not that one. Try another!')
    }
  }
  return (
    <div className="card-q">
      <h2 className="prompt">{card.prompt}</h2>
      <div className="sort-stage">
        {cur ? (
          <div key={i} className="sort-item">
            <span className="sort-emoji">{cur.emoji}</span>
            <span>{cur.label}</span>
          </div>
        ) : (
          <div className="sort-item sort-item--done">All sorted! 🎉</div>
        )}
        <div className="sort-count">
          {Math.min(i + 1, items.length)} / {items.length}
        </div>
      </div>
      <div className={`buckets buckets--${card.buckets.length}`}>
        {card.buckets.map((b) => (
          <button
            key={b.id}
            className={`bucket ${wrongBucket === b.id ? 'shake' : ''}`}
            onClick={() => drop(b.id)}
            disabled={!cur}
          >
            <span className="bucket-emoji">{b.emoji}</span>
            <span>{b.label}</span>
            {placed[b.id] ? <span className="bucket-badge">{placed[b.id]}</span> : null}
          </button>
        ))}
      </div>
    </div>
  )
}

export function OrderCard({ card, done, say, slip }: CardProps<'order'>) {
  const pool = useMemo(() => {
    let s = shuffle(card.items.map((_, i) => i))
    while (s.every((v, i) => v === i)) s = shuffle(s)
    return s
  }, [card])
  const [got, setGot] = useState<number[]>([])
  const [shake, setShake] = useState<number | null>(null)
  const [miss, setMiss] = useState(0)
  const tap = (k: number) => {
    if (got.includes(k)) return
    if (k === got.length) {
      const n = [...got, k]
      setGot(n)
      buzz(20)
      if (n.length === card.items.length) {
        say('good', card.feedback)
        done(miss === 0)
      }
    } else {
      setShake(k)
      setMiss((m) => m + 1)
      slip()
      buzz([20, 40, 20])
      say('try', 'Not first yet. What comes before that?')
      setTimeout(() => setShake(null), 450)
    }
  }
  return (
    <div className="card-q">
      <h2 className="prompt">{card.prompt}</h2>
      <ol className="order-slots">
        {card.items.map((_, n) => {
          const it = got[n] !== undefined ? card.items[got[n]] : null
          return (
            <li key={n} className={`slot ${it ? 'filled' : ''}`}>
              <span className="slot-n">{n + 1}</span>
              {it ? (
                <span className="slot-fill">
                  {it.emoji} {it.label}
                </span>
              ) : (
                <span className="slot-empty">tap below</span>
              )}
            </li>
          )
        })}
      </ol>
      <div className="order-pool">
        {pool.map((k) => (
          <button
            key={k}
            className={`chip ${got.includes(k) ? 'used' : ''} ${shake === k ? 'shake' : ''}`}
            onClick={() => tap(k)}
            disabled={got.includes(k)}
          >
            {card.items[k].emoji} {card.items[k].label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function TrainCard({ card, done, say }: CardProps<'train'>) {
  const [round, setRound] = useState(0)
  const acc = round === 0 ? 10 : card.steps[round - 1].accuracy
  const finished = round >= card.steps.length
  const train = () => {
    if (finished) return
    const r = round + 1
    setRound(r)
    buzz(15)
    if (r >= card.steps.length) {
      say('good', card.done)
      done(true)
    } else say('info', card.steps[r - 1].note)
  }
  const pose = finished ? 'excited' : round === 0 ? 'curious' : 'learning'
  return (
    <div className="card-q card-train">
      <Papi pose={pose} size={150} motion="pop" />
      <h2 className="prompt">{card.prompt}</h2>
      <div className="meter" role="meter" aria-valuenow={acc} aria-valuemin={0} aria-valuemax={100}>
        <div className="meter-fill" style={{ width: `${acc}%` }} />
        <span className="meter-label">Accuracy {acc}%</span>
      </div>
      <div className="rounds">
        {card.steps.map((_, i) => (
          <span key={i} className={`round-dot ${i < round ? 'on' : ''}`} />
        ))}
      </div>
      {!finished && (
        <button className="btn btn--gold big-tap" onClick={train}>
          🏋️ Train round {round + 1}
        </button>
      )}
    </div>
  )
}

export function TryModelCard({ card, done, say }: CardProps<'tryModel'>) {
  const [tried, setTried] = useState<Set<number>>(new Set())
  const [cur, setCur] = useState<number | null>(null)
  const [thinking, setThinking] = useState(false)
  const run = (i: number) => {
    if (thinking) return
    setCur(i)
    setThinking(true)
    setTimeout(() => {
      setThinking(false)
      const n = new Set(tried).add(i)
      setTried(n)
      const it = card.inputs[i]
      const unsure = it.confidence < 70
      say(unsure ? 'info' : 'good', it.note)
      if (n.size >= card.inputs.length) done(true)
    }, 900)
  }
  const out = cur !== null ? card.inputs[cur] : null
  return (
    <div className="card-q">
      <h2 className="prompt">{card.prompt}</h2>
      <div className="model-box">
        <div className="model-in">{out ? out.emoji : '🖼️'}</div>
        <div className={`model-brain ${thinking ? 'busy' : ''}`}>🧠</div>
        <div className="model-out">
          {thinking && <span className="dots">thinking•••</span>}
          {!thinking && out && (
            <>
              <strong>{out.guess}</strong>
              <div className="mini-meter">
                <div style={{ width: `${out.confidence}%` }} className={out.confidence < 70 ? 'low' : ''} />
              </div>
              <small>{out.confidence}% sure</small>
            </>
          )}
          {!thinking && !out && <small>waiting…</small>}
        </div>
      </div>
      <div className="photos">
        {card.inputs.map((it, i) => (
          <button key={i} className={`option option--photo ${tried.has(i) ? 'seen' : ''} ${cur === i ? 'current' : ''}`} onClick={() => run(i)}>
            <span className="option-emoji">{it.emoji}</span>
            <span>{it.label}</span>
          </button>
        ))}
      </div>
      <p className="hint">Try all {card.inputs.length} photos</p>
    </div>
  )
}

export function RecapCard({ card, done }: CardProps<'recap'>) {
  useEffect(() => done(true), [done])
  return (
    <div className="card-recap">
      <Papi pose="proud" size={card.points.length > 3 ? 104 : 150} motion="pop" />
      <h2 className="prompt">{card.title}</h2>
      <ul className="recap-list">
        {card.points.map((p, i) => (
          <li key={i} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
            <span className="recap-check">✓</span>
            {p}
          </li>
        ))}
      </ul>
    </div>
  )
}

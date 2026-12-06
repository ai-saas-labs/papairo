import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, NameIt, useSteps } from '../LabShell'
import { Range } from '../viz'
import type { LabProps } from './types'

const CHAPTERS = ['Meet the knobs', 'Tune by hand', 'Papi learns alone', 'Nudge size', 'Use it']
const STEPS = [
  { id: 'intro', chapter: 0 },
  { id: 'knob1', chapter: 0 },
  { id: 'knob2', chapter: 1 },
  { id: 'weights', chapter: 1 },
  { id: 'step', chapter: 2 },
  { id: 'run', chapter: 2 },
  { id: 'training', chapter: 2 },
  { id: 'rate', chapter: 3 },
  { id: 'use', chapter: 4 },
] as const

/** The shop's old receipts: toppings on the pizza, and what was charged. The hidden rule is $6 plain + $2 per topping. */
const RECEIPTS = [
  { n: 0, price: 6 },
  { n: 1, price: 8 },
  { n: 2, price: 10 },
  { n: 4, price: 14 },
]
const NUDGE = 0.15
const RATES = [
  { id: 'tiny', emoji: '🐢', label: 'Tiny', lr: 0.01 },
  { id: 'medium', emoji: '👟', label: 'Medium', lr: NUDGE },
  { id: 'huge', emoji: '🦘', label: 'Huge', lr: 0.5 },
] as const
type RateId = (typeof RATES)[number]['id']
const RATE_TRIES = 60
const TOPPINGS = ['🍄', '🫑', '🧅', '🍅', '🌽', '🍍', '🫒', '🌶️']

const guessFor = (base: number, extra: number, n: number) => base + extra * n
const totalMiss = (base: number, extra: number) => RECEIPTS.reduce((s, r) => s + Math.abs(guessFor(base, extra, r.n) - r.price), 0)
/** Money, without noise: $6, $7.50, $-1,204. */
const money = (v: number) => {
  if (!Number.isFinite(v) || Math.abs(v) > 99999) return '$∞'
  const r = Math.round(v * 10) / 10
  const body = Math.abs(r) >= 1000 ? Math.round(Math.abs(r)).toLocaleString('en-US') : Number.isInteger(r) ? String(Math.abs(r)) : Math.abs(r).toFixed(2)
  return `${r < 0 ? '−' : ''}$${body}`
}
const toppingsLabel = (n: number) => (n === 0 ? 'Plain' : `${n} topping${n === 1 ? '' : 's'}`)

type Thought = { n: number; guess: number; price: number; dBase: number; dExtra: number }

export function KnobsLab({ lab, onExit, onFinish }: LabProps) {
  const { id, step, at, of, next, last } = useSteps(lab.id, STEPS)

  const [base, setBase] = useState(2)
  const [extra, setExtra] = useState(0)
  const knobs = useRef({ base: 2, extra: 0 })
  const set = (b: number, e: number) => {
    knobs.current = { base: b, extra: e }
    setBase(b)
    setExtra(e)
  }

  const [tries, setTries] = useState(0)
  const [thought, setThought] = useState<Thought | null>(null)
  const [running, setRunning] = useState(false)
  const [ran, setRan] = useState(false)
  const [results, setResults] = useState<Partial<Record<RateId, number>>>({})
  const [rate, setRate] = useState<RateId | null>(null)
  const [pizza, setPizza] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  // Each chapter starts the machine where it should be.
  useEffect(() => {
    if (id === 'step') {
      set(0, 0)
      setTries(0)
      setThought(null)
    }
    if (id === 'rate') {
      set(0, 0)
      setTries(0)
    }
    if (id === 'use') set(6, 2)
  }, [id])

  /** One round of training on one receipt: guess, check, nudge. Returns what happened. */
  const practise = (turn: number, lr: number): Thought => {
    const r = RECEIPTS[turn % RECEIPTS.length]
    const { base: b, extra: e } = knobs.current
    const guess = guessFor(b, e, r.n)
    const miss = guess - r.price
    const dBase = -lr * miss
    const dExtra = -lr * miss * r.n
    knobs.current = { base: b + dBase, extra: e + dExtra }
    return { n: r.n, guess, price: r.price, dBase, dExtra }
  }

  const runMany = (count: number, lr: number, from: number, pace: number, done: () => void) => {
    setRunning(true)
    let i = 0
    const tick = () => {
      const t = practise(from + i, lr)
      i++
      setThought(t)
      setBase(knobs.current.base)
      setExtra(knobs.current.extra)
      setTries(from + i)
      const wild = !Number.isFinite(knobs.current.base) || Math.abs(knobs.current.base) > 1e6
      if (i < count && !wild) timer.current = setTimeout(tick, pace)
      else {
        setRunning(false)
        done()
      }
    }
    tick()
  }

  const miss = totalMiss(base, extra)
  const allRight = miss < 0.05
  const tested = Object.keys(results).length

  // ---------- What Papi says, the one task, and when the step is done ----------
  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'intro') {
    pose = 'excited'
    say = 'I got a job at a pizza shop! But nobody told me the prices. All I have are 4 old receipts.'
    ready = true
    cta = 'Open the price machine'
  } else if (id === 'knob1') {
    ready = base === 6
    pose = ready ? 'happy' : 'building'
    say = ready ? 'A match! My machine now charges $6 for a plain pizza.' : 'My price machine has a knob. It sets my price for a plain pizza.'
    task = 'Drag the knob until the guess matches'
    win = 'A knob is just a number Papi can change. You set it to 6.'
  } else if (id === 'knob2') {
    ready = allRight
    pose = ready ? 'proud' : miss > 10 ? 'thinking' : 'learning'
    say = ready ? 'All 4 right! $6 plain, plus $2 for every topping.' : 'A second knob adds money for every topping.'
    task = 'Tune both knobs until all 4 match'
    win = 'You found the shop’s hidden prices, just from examples. Those 2 knobs are the whole model.'
  } else if (id === 'weights') {
    pose = 'thinking'
    say = 'You tuned 2 knobs by hand. A chatbot has billions. Nobody can drag that many…'
    ready = true
  } else if (id === 'step') {
    ready = tries >= 4
    pose = tries === 0 ? 'curious' : ready ? 'happy' : 'learning'
    const dir = thought && (Math.abs(thought.guess - thought.price) < 0.05 ? 'Spot on. No nudge needed.' : thought.guess < thought.price ? 'Too low! I turn my knobs up a little.' : 'Too high! I turn my knobs down a little.')
    say = tries === 0 ? 'So I’ll learn alone, starting from zero. My trick: guess, check, nudge.' : (dir ?? '')
    task = `Show Papi a receipt (${tries} of 4)`
    win = 'Guess, check, nudge. Four rounds in, and Papi is already closer.'
  } else if (id === 'run') {
    ready = ran && !running
    pose = ready ? 'proud' : running ? 'learning' : 'excited'
    say = ready ? `I found it! ${money(base)} plain, ${money(extra)} per topping. Nobody told me.` : running ? 'Guess, check, nudge. Guess, check, nudge…' : 'That was 4 rounds. I can do it much faster. Watch my knobs!'
    task = 'Let Papi practise'
    win = `${tries} rounds, and the knobs landed where you put them by hand. Papi learned the prices from receipts alone.`
  } else if (id === 'training') {
    pose = 'proud'
    say = 'What I just did has a name too.'
    ready = true
  } else if (id === 'rate') {
    ready = tested === RATES.length && !running
    const r = rate ? results[rate] : undefined
    pose = running ? 'learning' : rate === 'huge' && r !== undefined ? 'oops' : ready ? 'happy' : 'curious'
    say = running
      ? 'Guess, check, nudge…'
      : rate === 'tiny' && r !== undefined
        ? `So slow! After ${RATE_TRIES} rounds I am still off by ${money(r)}.`
        : rate === 'huge' && r !== undefined
          ? 'Whoa! I keep jumping right past the answer, and it gets worse every time.'
          : rate === 'medium' && r !== undefined
            ? `Got there in ${RATE_TRIES} rounds. This size works.`
            : 'One last choice: how big should each nudge be? Let’s experiment.'
    task = `Try all three nudge sizes (${tested} of 3)`
    win = 'Too small is slow. Too big overshoots. Picking this size, the learning rate, is a real job for AI engineers.'
  } else if (id === 'use') {
    ready = !RECEIPTS.some((r) => r.n === pizza)
    pose = ready ? 'proud' : 'excited'
    say = ready ? `${money(guessFor(base, extra, pizza))}, please! I never saw this pizza, but I know how to price it.` : 'Trained and ready! A customer wants a pizza that is not on any receipt.'
    task = 'Build a pizza with 3 toppings, or 5 and more'
    win = `No receipt had ${pizza} toppings. Papi priced it anyway, with what it learned. That is a model at work.`
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([
      'Tuned 2 knobs by hand until all 4 receipts matched',
      'Watched Papi train itself: guess, check, nudge, over and over',
      'Saw a nudge that was too big make everything worse',
      `Priced a ${pizza}-topping pizza that no receipt ever showed`,
    ])
  }

  const auto = id === 'step' || id === 'run' || id === 'rate'
  const shown = id === 'knob1' ? RECEIPTS.slice(0, 1) : RECEIPTS

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'intro' && (
        <div className="receipts receipts--intro">
          {RECEIPTS.map((r, i) => (
            <div key={r.n} className="receipt receipt--intro" style={{ animationDelay: `${0.15 + i * 0.15}s` }}>
              <Pizza n={r.n} size={56} />
              <span className="receipt-name">{toppingsLabel(r.n)}</span>
              <span className="price-tag">{money(r.price)}</span>
            </div>
          ))}
          <p className="lab-note">Can you work out the prices from these? Papi’s machine can learn to.</p>
        </div>
      )}

      {(id === 'knob1' || id === 'knob2' || auto) && (
        <>
          {id === 'step' && (
            <button
              className="btn btn--gold btn--xl"
              disabled={tries >= 4}
              onClick={() => {
                const t = practise(tries, NUDGE)
                setThought(t)
                setBase(knobs.current.base)
                setExtra(knobs.current.extra)
                setTries(tries + 1)
              }}
            >
              🧾 Show Papi a receipt
            </button>
          )}
          {id === 'run' && (
            <button
              className="btn btn--gold btn--xl"
              disabled={running || ran}
              onClick={() => {
                setRan(true)
                runMany(100, NUDGE, tries, 45, () => {})
              }}
            >
              {ran ? `Practice rounds: ${tries}` : '⏩ Practise 100 more times'}
            </button>
          )}
          {id === 'rate' && (
            <div className="rate-row rate-row--3" role="group" aria-label="Nudge size">
              {RATES.map((r) => {
                const res = results[r.id]
                const state = res === undefined ? '' : res < 0.5 ? 'rate--good' : r.id === 'huge' ? 'rate--boom' : 'rate--slow'
                return (
                  <button
                    key={r.id}
                    className={`rate ${rate === r.id ? 'rate--on' : ''} ${state}`}
                    disabled={running}
                    onClick={() => {
                      set(0, 0)
                      setRate(r.id)
                      setTries(0)
                      runMany(RATE_TRIES, r.lr, 0, 28, () => setResults((old) => ({ ...old, [r.id]: totalMiss(knobs.current.base, knobs.current.extra) })))
                    }}
                  >
                    <span className="rate-emoji">{r.emoji}</span>
                    <strong>{r.label}</strong>
                    <small>{res === undefined ? 'nudges' : res < 0.5 ? '✓ learned it' : r.id === 'huge' ? '💥 went wild' : '🐌 too slow'}</small>
                  </button>
                )
              })}
            </div>
          )}

          {id === 'step' ? (
            tries === 0 ? (
              <p className="thought thought--empty">Papi’s machine starts at $0 and $0. It knows nothing yet.</p>
            ) : (
              thought && <ThoughtCard key={tries} t={thought} />
            )
          ) : (
            <div className="receipts">
              <div className="receipts-head" aria-hidden>
                <span>Pizza</span>
                <span>Papi’s guess</span>
                <span>Receipt</span>
              </div>
              {shown.map((r) => {
                const g = guessFor(base, extra, r.n)
                const d = g - r.price
                const ok = Math.abs(d) < 0.05
                const active = auto && running && thought?.n === r.n
                return (
                  <div key={r.n} className={`receipt ${ok ? 'receipt--ok' : ''} ${active ? 'receipt--active' : ''}`}>
                    <Pizza n={r.n} size={36} />
                    <span className="receipt-name">
                      {toppingsLabel(r.n)}
                      {id === 'knob2' && r.n > 0 && (
                        <small>
                          {money(base)} + {r.n} × {money(extra)}
                        </small>
                      )}
                    </span>
                    <span className={`receipt-guess ${ok ? '' : d < 0 ? 'receipt-guess--low' : 'receipt-guess--high'}`}>
                      {money(g)}
                      <small>{ok ? '✓ match' : `${money(Math.abs(d))} too ${d < 0 ? 'low' : 'high'}`}</small>
                    </span>
                    <span className="price-tag">{money(r.price)}</span>
                  </div>
                )
              })}
            </div>
          )}

          {id !== 'knob1' && <MissBar miss={miss} />}

          <div className={`machine ${auto ? 'machine--auto' : ''}`}>
            {auto && <p className="machine-title">🤖 Papi turns the knobs now</p>}
            <Knob icon="🍕" label="Price of a plain pizza" short="Plain pizza" value={base} min={0} max={12} step={1} locked={auto} onChange={(v) => set(v, extra)} delta={id === 'step' && tries > 0 ? thought?.dBase : undefined} />
            {id !== 'knob1' && <Knob icon="🍄" label="Extra for each topping" short="Each topping" value={extra} min={0} max={5} step={0.5} locked={auto} onChange={(v) => set(base, v)} delta={id === 'step' && tries > 0 ? thought?.dExtra : undefined} />}
          </div>
        </>
      )}

      {id === 'weights' && (
        <NameIt emoji="🎛️" term="Weights" did="Yours had 2. So the machine has to tune itself. Let’s watch how.">
          The knobs inside a model. Every one is just a number, and training is the hunt for the right setting of each.
        </NameIt>
      )}

      {id === 'training' && (
        <NameIt emoji="🏋️" term="Training" did={`Papi did it ${tries} times. Big models do it billions of times, on huge computers.`}>
          Guess, check the mistake, nudge every knob a little, repeat. Engineers call it gradient descent.
        </NameIt>
      )}

      {id === 'use' && (
        <>
          <div className="builder">
            <Pizza n={pizza} size={170} emoji />
            <div className="builder-price" aria-live="polite">
              <small>Papi’s price</small>
              <strong key={pizza}>{money(guessFor(base, extra, pizza))}</strong>
              <em>
                {money(base)} + {pizza} × {money(extra)}
              </em>
            </div>
          </div>
          <div className="verdict-row">
            <button className="verdict-btn" disabled={pizza === 0} onClick={() => setPizza(pizza - 1)}>
              − Remove
            </button>
            <button className="verdict-btn verdict-btn--add" disabled={pizza >= TOPPINGS.length} onClick={() => setPizza(pizza + 1)}>
              + Add a topping
            </button>
          </div>
          <p className="lab-note">Receipts only showed 0, 1, 2 and 4 toppings.</p>
        </>
      )}
    </LabShell>
  )
}

// ---------- Pieces of the screen ----------

/** Fixed spots for toppings, so a pizza always looks the same. */
const SPOTS = [
  [50, 30],
  [70, 50],
  [34, 54],
  [54, 70],
  [50, 50],
  [30, 36],
  [70, 32],
  [72, 68],
]

function Pizza({ n, size, emoji }: { n: number; size: number; emoji?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="pizza" role="img" aria-label={n === 0 ? 'A plain pizza' : `A pizza with ${n} topping${n === 1 ? '' : 's'}`}>
      <circle cx="50" cy="50" r="47" fill="#e9a23b" />
      <circle cx="50" cy="50" r="39" fill="#ffd96b" />
      <circle cx="50" cy="50" r="39" fill="none" stroke="#f6b84a" strokeWidth="2" />
      {SPOTS.slice(0, n).map(([x, y], i) =>
        emoji ? (
          <text key={i} x={x} y={y + 6} textAnchor="middle" fontSize="17" className="pizza-top">
            {TOPPINGS[i]}
          </text>
        ) : (
          <circle key={i} cx={x} cy={y} r="8" fill="#e2553f" stroke="#b93a28" strokeWidth="1.5" />
        ),
      )}
    </svg>
  )
}

function Knob({ icon, label, short, value, min, max, step, onChange, locked, delta }: { icon: string; label: string; short: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; locked?: boolean; delta?: number }) {
  const clamped = Math.max(min, Math.min(max, Number.isFinite(value) ? value : max))
  const bump = (d: number) => onChange(Math.max(min, Math.min(max, value + d)))
  const off = value < min - 0.01 || value > max + 0.01
  const val = (
    <strong className="dial-value">
      {money(value)}
      {delta !== undefined && Math.abs(delta) > 0.004 && (
        <em key={delta} className={`dial-delta ${delta > 0 ? 'up' : 'down'}`}>
          {delta > 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)}
        </em>
      )}
      {delta !== undefined && Math.abs(delta) <= 0.004 && <em className="dial-delta same">stays</em>}
    </strong>
  )
  const slider = <Range min={min} max={max} step={locked ? 0.01 : step} value={clamped} disabled={locked} onChange={(e) => onChange(+e.target.value)} aria-label={label} />
  if (locked)
    return (
      <div className={`dial dial--mini ${off ? 'dial--off' : ''}`}>
        <span className="dial-label">
          <span aria-hidden>{icon}</span> {short}
        </span>
        {slider}
        {val}
      </div>
    )
  return (
    <div className="dial">
      <div className="dial-top">
        <span className="dial-label">
          <span aria-hidden>{icon}</span> {label}
        </span>
        {val}
      </div>
      <div className="dial-row">
        <button className="dial-btn" onClick={() => bump(-step)} disabled={value <= min} aria-label={`Lower ${label}`}>
          −
        </button>
        {slider}
        <button className="dial-btn" onClick={() => bump(step)} disabled={value >= max} aria-label={`Raise ${label}`}>
          +
        </button>
      </div>
    </div>
  )
}

/** How far off Papi is across all four receipts, as one shrinking bar. */
function MissBar({ miss }: { miss: number }) {
  const ok = miss < 0.05
  const pct = Math.min(100, (miss / 38) * 100)
  return (
    <div className={`missbar ${ok ? 'missbar--ok' : ''}`} role="img" aria-label={`Papi is off by ${money(miss)} in total`}>
      <span className="missbar-face" aria-hidden>
        {ok ? '🤩' : miss > 38 ? '😵' : miss > 12 ? '😟' : miss > 2 ? '🙂' : '😀'}
      </span>
      <span className="missbar-track">
        <i style={{ width: `${ok ? 0 : Math.max(3, pct)}%` }} />
      </span>
      <span className="missbar-label">{ok ? 'All correct!' : `Off by ${money(miss)} in total`}</span>
    </div>
  )
}

/** One round of training, spelled out on the receipt Papi is looking at. */
function ThoughtCard({ t }: { t: Thought }) {
  const d = t.guess - t.price
  const ok = Math.abs(d) < 0.05
  return (
    <div className="thought" aria-live="polite">
      <div className="thought-receipt">
        <Pizza n={t.n} size={44} />
        <strong>{toppingsLabel(t.n)}</strong>
        <span className="price-tag">{money(t.price)}</span>
      </div>
      <ol>
        <li>
          <span>1</span> Guess: <b>{money(t.guess)}</b>
        </li>
        <li>
          <span>2</span> Check the receipt: <b>{money(t.price)}</b>
        </li>
        <li>
          <span>3</span>{' '}
          {ok ? (
            'Spot on, no nudge'
          ) : (
            <>
              {money(Math.abs(d))} too {d < 0 ? 'low' : 'high'}, so nudge <b>{d < 0 ? 'up ▲' : 'down ▼'}</b>
            </>
          )}
          {t.n === 0 && !ok && <small>No toppings on this one, so only the plain knob moves.</small>}
        </li>
      </ol>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'meet', chapter: 0 },
  { id: 'train', chapter: 1 },
  { id: 'test', chapter: 1 },
  { id: 'sweet', chapter: 2 },
  { id: 'more', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

// ---------- The world: Papi's ice cream stand ----------

const T0 = 10
const T1 = 40
const S1 = 220
/** How ice cream sales really depend on temperature. The model never sees this, only noisy days. */
const truth = (t: number) => 10 + 0.12 * (t - T0) ** 2 + 1.8 * (t - T0)

type Pt = { t: number; s: number }

/** A fixed random sequence, so everyone sees the same days. */
function rng(seed: number) {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}
function days(n: number, seed: number): Pt[] {
  const r = rng(seed)
  return Array.from({ length: n }, (_, i) => {
    const t = T0 + 1 + ((i + r() * 0.9) / n) * (T1 - T0 - 2)
    const noise = (r() + r() + r() - 1.5) * 22
    return { t, s: Math.max(0, Math.round(truth(t) + noise)) }
  })
}
const TRAIN = days(10, 10)
const TEST = days(8, 113)
const MORE = [...TRAIN, ...days(30, 42)]

// ---------- The model: a curve with a "wiggliness" knob (polynomial degree) ----------

const xs = (t: number) => ((t - T0) / (T1 - T0)) * 2 - 1

/** Least-squares fit of a polynomial of degree d. Returns the coefficients. */
function fit(pts: Pt[], d: number): number[] {
  const n = d + 1
  const A = Array.from({ length: n }, () => new Array(n).fill(0))
  const b = new Array(n).fill(0)
  for (const p of pts) {
    const x = xs(p.t)
    const pw = Array.from({ length: n }, (_, i) => x ** i)
    for (let i = 0; i < n; i++) {
      b[i] += pw[i] * p.s
      for (let j = 0; j < n; j++) A[i][j] += pw[i] * pw[j]
    }
  }
  for (let i = 0; i < n; i++) A[i][i] += 1e-9
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < n; c++) {
    let piv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r
    ;[A[c], A[piv]] = [A[piv], A[c]]
    ;[b[c], b[piv]] = [b[piv], b[c]]
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c]
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]
      b[r] -= f * b[c]
    }
  }
  const w = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]
    for (let k = r + 1; k < n; k++) s -= A[r][k] * w[k]
    w[r] = s / A[r][r]
  }
  return w
}
const predict = (w: number[], t: number) => w.reduce((s, c, i) => s + c * xs(t) ** i, 0)
const miss = (w: number[], pts: Pt[]) => Math.round(pts.reduce((s, p) => s + Math.abs(predict(w, p.t) - p.s), 0) / pts.length)

// ---------- Drawing ----------

const W = 320
const H = 220
const PAD = 26
const px = (t: number) => PAD + ((t - T0) / (T1 - T0)) * (W - PAD - 8)
const py = (s: number) => H - PAD - (s / S1) * (H - PAD - 8)
const toS = (y: number) => ((H - PAD - y) / (H - PAD - 8)) * S1

type Run = { d: number; train: number; test: number }

export function OverfitLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [guess, setGuess] = useState<number | null>(null)
  const [d, setD] = useState(1)
  const [model, setModel] = useState<{ d: number; w: number[]; data: 'small' | 'big' } | null>(null)
  const [shown, setShown] = useState<number[] | null>(null)
  const [runs, setRuns] = useState<Run[]>([])
  const [testShown, setTestShown] = useState(0)
  const [big, setBig] = useState(false)
  const [bigRun, setBigRun] = useState<Run | null>(null)
  const anim = useRef(0)

  const data = big ? MORE : TRAIN
  const trained = model?.w
  const trainMiss = trained ? miss(trained, data) : null
  const testMiss = trained ? miss(trained, TEST) : null
  const bestD = useMemo(() => {
    let best = 1
    for (let k = 1; k <= 9; k++) if (miss(fit(TRAIN, k), TEST) < miss(fit(TRAIN, best), TEST)) best = k
    return best
  }, [])
  const bestTest = miss(fit(TRAIN, bestD), TEST)

  // Training, drawn: the curve slides from the old one to the new fit.
  const train = () => {
    const w = fit(data, d)
    const from = shown ?? new Array(w.length).fill(0)
    const start = performance.now()
    cancelAnimationFrame(anim.current)
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 700)
      const e = 1 - (1 - k) ** 3
      setShown(w.map((c, i) => (from[i] ?? 0) * (1 - e) + c * e))
      if (k < 1) anim.current = requestAnimationFrame(tick)
    }
    anim.current = requestAnimationFrame(tick)
    setModel({ d, w, data: big ? 'big' : 'small' })
    const run = { d, train: miss(w, data), test: miss(w, TEST) }
    if (big) setBigRun(run)
    else setRuns((rs) => [...rs.filter((r) => r.d !== d), run])
  }
  useEffect(() => () => cancelAnimationFrame(anim.current), [])

  // The new days appear one by one.
  useEffect(() => {
    if (id !== 'test' || testShown === 0 || testShown >= TEST.length) return
    const t = setTimeout(() => setTestShown((n) => n + 1), 280)
    return () => clearTimeout(t)
  }, [id, testShown])

  const showTest = id === 'test' ? testShown : id === 'sweet' || id === 'more' ? TEST.length : 0
  const modelIsCurrent = model && model.d === d && model.data === (big ? 'big' : 'small')

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'meet') {
    pose = 'happy'
    say = 'This is my ice cream stand! Each dot is one day: how hot it was, and how many ice creams I sold.'
    task = 'Guess: tap the dotted line to say how many I’ll sell on a 35° day'
    ready = guess !== null
    win = `You guessed about ${Math.round(guess ?? 0)}. You looked at the dots and followed the pattern. Now let’s train a model to do that.`
    winIcon = '🍦'
  } else if (id === 'train') {
    const perfect = trainMiss !== null && trainMiss <= 1 && modelIsCurrent
    pose = perfect ? 'excited' : 'building'
    say = !model ? 'Press Train. The model draws the best line it can through my days.' : perfect ? 'A perfect score! It hits every single day.' : `Misses by ${trainMiss} ice creams a day. Turn up the wiggliness so it can bend more, and train again.`
    task = !model ? 'Press Train' : !perfect ? 'Get a perfect score: 0 misses' : undefined
    ready = !!perfect
    win = 'Zero misses on the days it trained on. Is it a great model? Let’s check it on days it has never seen.'
    winIcon = '💯'
  } else if (id === 'test') {
    pose = testShown >= TEST.length ? 'oops' : 'curious'
    say = testShown === 0 ? 'Six new days just happened. The model never saw them. This is its real test.' : testShown < TEST.length ? 'Here they come…' : `Ouch! On new days it misses by ${testMiss} ice creams. On old days it missed by 0.`
    task = testShown === 0 ? 'Reveal the new days' : undefined
    ready = testShown >= TEST.length
    win = 'It memorised my old days, wiggles and all, instead of learning the pattern. That has a name: overfitting.'
    winIcon = '🤯'
  } else if (id === 'sweet') {
    const good = modelIsCurrent && testMiss !== null && testMiss <= bestTest + 1
    pose = good ? 'proud' : 'investigating'
    say = good ? `Found it! Wiggliness ${model!.d} misses new days by only ${testMiss}.` : 'Your mission: find the wiggliness that does best on the NEW days. Try a few, and watch the scoreboard.'
    task = !good ? (runs.length >= 4 ? 'Hint: a little bend, not a lot' : 'Find the best score on new days') : undefined
    ready = !!good
    win = 'Not too simple, not too wiggly. The best model is the one that does well on days it has never seen.'
    winIcon = '🎯'
  } else if (id === 'more') {
    const done = !!bigRun && bigRun.d >= 7
    pose = done ? 'level-up' : 'thinking'
    say = !big ? 'One more trick. What if I had more days to learn from?' : done ? `Even super wiggly, it now misses new days by just ${bigRun!.test}.` : 'Now turn the wiggliness way up again, and train.'
    task = !big ? 'Collect 30 more days' : !done ? 'Train with wiggliness 7 or more' : undefined
    ready = done
    win = 'With lots of data, there are too many dots to memorise, so it has to learn the real pattern. That’s why big AI needs big data.'
    winIcon = '📈'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you found has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (id === 'train' || id === 'test') setD(1)
    if (!last) return next()
    onFinish([`Got a perfect training score, then saw it miss new days by ${miss(fit(TRAIN, 9), TEST)} ice creams`, `Found the best wiggliness: ${bestD}`, 'Saw more data beat memorising'])
  }

  const curve = shown
    ? Array.from({ length: 121 }, (_, i) => {
        const t = T0 + (i / 120) * (T1 - T0)
        return `${i ? 'L' : 'M'}${px(t).toFixed(1)},${py(Math.max(-60, Math.min(S1 + 60, predict(shown, t)))).toFixed(1)}`
      }).join(' ')
    : ''

  const graph = (
    <svg
      className={`fit-graph ${id === 'meet' && guess === null ? 'fit-graph--tap' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      onClick={(e) => {
        if (id !== 'meet') return
        const r = e.currentTarget.getBoundingClientRect()
        const y = ((e.clientY - r.top) / r.height) * H
        setGuess(Math.max(0, Math.min(S1, toS(y))))
      }}
      role="img"
      aria-label="Ice creams sold against temperature"
    >
      <defs>
        <clipPath id="plot">
          <rect x={PAD} y={0} width={W - PAD} height={H - PAD} />
        </clipPath>
      </defs>
      {[0, 50, 100, 150, 200].map((s) => (
        <g key={s}>
          <line x1={PAD} x2={W - 4} y1={py(s)} y2={py(s)} className="fit-grid" />
          <text x={PAD - 4} y={py(s) + 3} className="fit-axis" textAnchor="end">
            {s}
          </text>
        </g>
      ))}
      {[10, 20, 30, 40].map((t) => (
        <text key={t} x={px(t)} y={H - 8} className="fit-axis" textAnchor="middle">
          {t}°
        </text>
      ))}
      {id === 'meet' && <line x1={px(35)} x2={px(35)} y1={4} y2={H - PAD} className="fit-guide" />}
      {guess !== null && (
        <text x={px(35)} y={py(guess) + 6} textAnchor="middle" className="fit-guess">
          ⭐
        </text>
      )}
      <g clipPath="url(#plot)">
        {shown && <path d={curve} className={`fit-line ${model && model.d >= 7 ? 'fit-line--wild' : ''}`} />}
        {trained &&
          TEST.slice(0, showTest).map((p, i) => <line key={`e${i}`} x1={px(p.t)} x2={px(p.t)} y1={py(p.s)} y2={py(Math.max(-60, Math.min(S1 + 60, predict(trained, p.t))))} className="fit-err" />)}
      </g>
      {data.map((p, i) => (
        <circle key={`d${i}`} cx={px(p.t)} cy={py(p.s)} r={big && i >= TRAIN.length ? 3.2 : 5} className="fit-dot" />
      ))}
      {TEST.slice(0, showTest).map((p, i) => (
        <rect key={`t${i}`} x={px(p.t) - 5} y={py(p.s) - 5} width={10} height={10} rx={2} className="fit-test" />
      ))}
    </svg>
  )

  const knob = (
    <div className="fit-knob">
      <label htmlFor="wig">
        Wiggliness <b>{d}</b>
        <small>{d <= 1 ? 'a straight line' : d <= 3 ? 'a gentle bend' : d <= 6 ? 'quite bendy' : 'very wiggly'}</small>
      </label>
      <input id="wig" type="range" min={1} max={9} value={d} onChange={(e) => setD(Number(e.target.value))} style={{ '--pct': `${((d - 1) / 8) * 100}%` } as React.CSSProperties} />
      <button className="btn btn--gold" onClick={train} disabled={!!modelIsCurrent}>
        🎓 Train
      </button>
    </div>
  )

  const scores = trained && (
    <div className="fit-scores">
      <div className="fit-score fit-score--train">
        <small>Old days (training)</small>
        <b>{trainMiss}</b>
        <span>ice creams off</span>
      </div>
      {showTest > 0 && (
        <div className="fit-score fit-score--test">
          <small>New days (test)</small>
          <b>{testShown >= TEST.length || id !== 'test' ? testMiss : '…'}</b>
          <span>ice creams off</span>
        </div>
      )}
    </div>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id !== 'learned' && (
        <div className="fit-card">
          <p className="fit-legend">
            <span>
              <i className="lg-dot" /> Days it learns from
            </span>
            {showTest > 0 && (
              <span>
                <i className="lg-test" /> New days
              </span>
            )}
            {shown && (
              <span>
                <i className="lg-line" /> The model
              </span>
            )}
          </p>
          {graph}
        </div>
      )}

      {(id === 'train' || id === 'sweet' || (id === 'more' && big)) && knob}
      {id !== 'meet' && id !== 'learned' && scores}

      {id === 'test' && testShown === 0 && (
        <button className="btn btn--primary btn--xl" onClick={() => setTestShown(1)}>
          📅 Reveal the new days
        </button>
      )}

      {id === 'sweet' && runs.length > 0 && (
        <div className="board">
          <p className="board-title">Scoreboard: how far off, by wiggliness</p>
          {[...runs]
            .sort((a, b) => a.d - b.d)
            .map((r) => (
              <div key={r.d} className={`board-row ${model?.d === r.d && !big ? 'board-row--now' : ''}`}>
                <span>{r.d}</span>
                <div>
                  <i className="board-train" style={{ width: `${Math.min(100, r.train * 2)}%` }} />
                  <i className="board-test" style={{ width: `${Math.min(100, r.test * 2)}%` }} />
                </div>
                <small>
                  {r.train} · <b>{r.test}</b>
                </small>
              </div>
            ))}
          <p className="board-key">
            <i className="board-train" /> old days <i className="board-test" /> new days (lower is better)
          </p>
        </div>
      )}

      {id === 'more' && !big && (
        <button
          className="btn btn--primary btn--xl"
          onClick={() => {
            setBig(true)
            setShown(null)
            setModel(null)
            setD(9)
          }}
        >
          🍦 Collect 30 more days
        </button>
      )}

      {id === 'learned' && (
        <>
          <Learned term="Overfitting">A model that memorises its training data instead of learning the pattern. It looks perfect in practice and fails in real life.</Learned>
          <Learned term="Training vs testing">Always keep some data the model never sees, and judge it on that. Every real AI is tested this way before it is used.</Learned>
        </>
      )}
    </LabShell>
  )
}

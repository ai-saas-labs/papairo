import { useRef, useState } from 'react'
import { LabFrame, UnderTheHood, type Coach } from '../LabFrame'
import { LineChart, Range } from '../viz'
import type { LabProps } from './types'

// Papi's lemonade stand: hours of sunshine → cups sold. Real-looking, slightly noisy data.
const X = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const Y = [11, 17, 19, 25, 27, 31, 37, 38, 45, 47]
const STAGES = ['Tune by hand', 'Let Papi train', 'Pick the step size']
const HAND_GOAL = 3
const RATES = [
  { lr: 0.001, label: 'Tiny' },
  { lr: 0.005, label: 'Small' },
  { lr: 0.02, label: 'Just right?' },
  { lr: 0.03, label: 'Big' },
]

const miss = (w: number, b: number) => Math.sqrt(X.reduce((s, x, i) => s + (w * x + b - Y[i]) ** 2, 0) / X.length)
const grads = (w: number, b: number) => {
  let gw = 0
  let gb = 0
  X.forEach((x, i) => {
    const e = w * x + b - Y[i]
    gw += (2 * e * x) / X.length
    gb += (2 * e) / X.length
  })
  return { gw, gb }
}
const fmt = (n: number, d = 2) => (Math.abs(n) > 9999 ? n.toExponential(1) : n.toFixed(d))

export function KnobsLab({ lab, onExit, onFinish }: LabProps) {
  const [stage, setStage] = useState(0)
  const [w, setW] = useState(0)
  const [b, setB] = useState(20)
  const [handBest, setHandBest] = useState(Infinity)
  const [moves, setMoves] = useState(0)

  const [steps, setSteps] = useState(0)
  const [hist, setHist] = useState<number[]>([])
  const [last, setLast] = useState<{ gw: number; gb: number; dw: number; db: number } | null>(null)
  const [running, setRunning] = useState(false)
  const [manualSteps, setManualSteps] = useState(0)

  const [lr, setLr] = useState(0.02)
  const [tried, setTried] = useState<Record<string, { final: number; exploded: boolean; curve: number[] }>>({})
  const pos = useRef({ w: 0, b: 0 })

  const err = miss(w, b)
  const exploded = !Number.isFinite(err) || err > 1000

  const setKnob = (nw: number, nb: number) => {
    setW(nw)
    setB(nb)
    setMoves((m) => m + 1)
    if (stage === 0) setHandBest((h) => Math.min(h, miss(nw, nb)))
  }

  const reset = () => {
    pos.current = { w: 0, b: 0 }
    setW(0)
    setB(0)
    setHist([miss(0, 0)])
    setSteps(0)
    setLast(null)
  }

  const step = (rate: number) => {
    const { w: cw, b: cb } = pos.current
    const g = grads(cw, cb)
    const dw = -rate * g.gw
    const db = -rate * g.gb
    pos.current = { w: cw + dw, b: cb + db }
    return { ...g, dw, db }
  }

  const run = (n: number, rate: number, after?: (curve: number[]) => void) => {
    setRunning(true)
    let left = n
    const curve: number[] = []
    const tick = () => {
      const per = n > 60 ? 4 : 1
      let info = null
      const fresh: number[] = []
      for (let i = 0; i < per && left > 0; i++, left--) {
        info = step(rate)
        fresh.push(miss(pos.current.w, pos.current.b))
      }
      curve.push(...fresh)
      setW(pos.current.w)
      setB(pos.current.b)
      setLast(info)
      setSteps((s) => s + fresh.length)
      setHist((h) => [...h, ...fresh])
      if (left > 0) setTimeout(tick, n > 60 ? 16 : 60)
      else {
        setRunning(false)
        after?.(curve)
      }
    }
    tick()
  }

  // ---------- Coaching ----------
  const coach: Coach = (() => {
    if (stage === 0) {
      if (moves === 0) return { pose: 'curious', text: 'My lemonade stand! Each dot is a day: hours of sun, and cups I sold. My model is one line: cups = w × sun + b. Drag the two knobs to fit the dots.' }
      if (err > 8) return { pose: 'thinking', text: 'The coral lines are my mistakes on each day. Make them short! Try the slope knob (w) first.' }
      if (err > HAND_GOAL) return { pose: 'learning', text: `Warmer! I miss by ${err.toFixed(1)} cups on an average day. Get it under ${HAND_GOAL}.` }
      return { pose: 'happy', text: `Nice tuning! Your best: off by ${handBest.toFixed(2)} cups a day. You just did what training does, by hand. Now let me try.` }
    }
    if (stage === 1) {
      if (steps === 0) return { pose: 'thinking', text: 'I start from w = 0 and b = 0, knowing nothing. Each step I measure which way each knob should turn to shrink the error, then turn it a little. Tap Step.' }
      if (manualSteps < 3) return { pose: 'investigating', text: `See the numbers? The "slope" tells me which way is downhill. Big slope, big turn. Tap Step a couple more times.` }
      if (err > handBest + 0.05) return { pose: 'learning', text: `Error ${err.toFixed(2)}. You got ${handBest.toFixed(2)} by hand. Let me run lots of steps fast and try to beat you.` }
      return { pose: 'proud', text: `${steps} steps and I miss by ${err.toFixed(2)} cups, ${err < handBest ? 'better than' : 'as good as'} your ${handBest.toFixed(2)}. Big models do exactly this, with billions of knobs.` }
    }
    const kinds = Object.values(tried)
    if (kinds.length === 0) return { pose: 'curious', text: 'One more knob: how big each step is (the learning rate). Pick one and train 40 steps from scratch.' }
    if (!kinds.some((k) => k.exploded)) return { pose: 'thinking', text: 'Now try a big step size. What could go wrong?' }
    if (!kinds.some((k) => !k.exploded && k.final < 3.5)) return { pose: 'oops', text: 'Boom! Steps too big jump right over the valley, and the error explodes. Find one that gets the error under 3.5 in 40 steps.' }
    return { pose: 'proud', text: 'Too small crawls, too big explodes, just right lands. Choosing that is a real job for AI engineers.' }
  })()

  const doneLr = Object.values(tried)
  const ready =
    stage === 0
      ? handBest < HAND_GOAL
      : stage === 1
        ? manualSteps >= 3 && !running && err <= Math.max(handBest + 0.05, 1.2)
        : doneLr.some((k) => k.exploded) && doneLr.some((k) => !k.exploded && k.final < 3.5) && !running
  const goal =
    stage === 0
      ? `Drag the knobs until the average miss is under ${HAND_GOAL} cups`
      : stage === 1
        ? manualSteps < 3
          ? `Tap “Step” to train by one step (${manualSteps}/3)`
          : `Train until Papi matches your ${Number.isFinite(handBest) ? handBest.toFixed(2) : ''}`
        : 'Find a step size that explodes, and one that lands under 3.5'

  const next = () => {
    if (stage === 0) {
      setStage(1)
      reset()
      return
    }
    if (stage === 1) {
      setStage(2)
      reset()
      return
    }
    onFinish([
      `Tuned 2 weights by hand to an average miss of ${handBest.toFixed(2)} cups`,
      `Ran ${steps > 0 ? 'gradient descent' : 'training'} and watched the error fall step by step`,
      `Tried ${doneLr.length} learning rates and saw one explode`,
      'Know why training is just “measure the slope, turn the knob, repeat”',
    ])
  }

  // ---------- Chart ----------
  const VW = 320
  const VH = 220
  const px = (x: number) => 30 + (x / 10.5) * (VW - 40)
  const py = (y: number) => VH - 24 - (y / 60) * (VH - 40)
  const clampY = (y: number) => Math.max(-40, Math.min(VH + 40, py(y)))

  return (
    <LabFrame lab={lab} stages={STAGES} stage={stage} coach={coach} goal={goal} ready={ready} onNext={next} onExit={onExit}>
      <div className="plot-card">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="plot" role="img" aria-label={`Lemonade data and the line cups = ${w.toFixed(1)} × sun + ${b.toFixed(1)}`}>
          {[0, 20, 40, 60].map((y) => (
            <g key={y}>
              <line x1={30} x2={VW - 6} y1={py(y)} y2={py(y)} className="plot-grid" />
              <text x={24} y={py(y) + 4} className="plot-tick" textAnchor="end">
                {y}
              </text>
            </g>
          ))}
          {[0, 5, 10].map((x) => (
            <text key={x} x={px(x)} y={VH - 6} className="plot-tick" textAnchor="middle">
              {x}h
            </text>
          ))}
          {!exploded &&
            X.map((x, i) => <line key={i} x1={px(x)} x2={px(x)} y1={py(Y[i])} y2={clampY(w * x + b)} className="plot-miss" />)}
          <line x1={px(0)} x2={px(10.5)} y1={clampY(b)} y2={clampY(w * 10.5 + b)} className="plot-line" />
          {X.map((x, i) => (
            <text key={i} x={px(x)} y={py(Y[i]) + 6} textAnchor="middle" className="plot-dot">
              🍋
            </text>
          ))}
        </svg>
        <p className="formula">
          cups = <b className="k-w">{fmt(w, 1)}</b> × sun + <b className="k-b">{fmt(b, 1)}</b>
          <span className={`miss-pill ${exploded ? 'miss-pill--boom' : err < HAND_GOAL ? 'miss-pill--good' : ''}`}>
            {exploded ? '💥 error exploded' : `avg miss ${err.toFixed(2)} cups`}
          </span>
        </p>
      </div>

      {stage === 0 && (
        <div className="knobs">
          <label className="knob">
            <span>
              <b className="k-w">w</b> extra cups per sunny hour <strong>{w.toFixed(1)}</strong>
            </span>
            <Range min={0} max={8} step={0.1} value={w} onChange={(e) => setKnob(+e.target.value, b)} />
          </label>
          <label className="knob">
            <span>
              <b className="k-b">b</b> cups on a cloudy day <strong>{b.toFixed(1)}</strong>
            </span>
            <Range min={0} max={40} step={0.5} value={b} onChange={(e) => setKnob(w, +e.target.value)} />
          </label>
          {Number.isFinite(handBest) && <p className="lab-note">Your best so far: {handBest.toFixed(2)} cups</p>}
        </div>
      )}

      {stage === 1 && (
        <>
          {last && (
            <div className="grad-card" aria-live="polite">
              <div>
                <small>Slope of the error for w</small>
                <strong>{fmt(last.gw)}</strong>
                <em>
                  so w {last.dw >= 0 ? '↑' : '↓'} {fmt(Math.abs(last.dw), 3)}
                </em>
              </div>
              <div>
                <small>Slope of the error for b</small>
                <strong>{fmt(last.gb)}</strong>
                <em>
                  so b {last.db >= 0 ? '↑' : '↓'} {fmt(Math.abs(last.db), 3)}
                </em>
              </div>
            </div>
          )}
          <LineChart values={hist} label={`Error after ${steps} step${steps === 1 ? '' : 's'}`} />
          <div className="label-row">
            <button
              className="btn btn--gold"
              disabled={running}
              onClick={() => {
                const info = step(0.02)
                setW(pos.current.w)
                setB(pos.current.b)
                setLast(info)
                setSteps((s) => s + 1)
                setManualSteps((m) => m + 1)
                setHist((h) => [...h, miss(pos.current.w, pos.current.b)])
              }}
            >
              👣 Step
            </button>
            <button className="btn btn--ghost" disabled={running || manualSteps < 3} onClick={() => run(100, 0.02)}>
              ⏩ 100 steps
            </button>
          </div>
          <UnderTheHood title="Where do those slopes come from?">
            <p>
              The error is the average of (prediction − real cups)². Calculus gives its slope for each knob: for w it is the average of 2 × miss × sun, for b
              the average of 2 × miss. Each step: <b>knob = knob − 0.02 × slope</b>. That is gradient descent. Backpropagation is just a fast way to get these
              slopes when there are billions of knobs in many layers.
            </p>
          </UnderTheHood>
        </>
      )}

      {stage === 2 && (
        <>
          <div className="rate-row" role="radiogroup" aria-label="Learning rate">
            {RATES.map((r) => (
              <button
                key={r.lr}
                role="radio"
                aria-checked={lr === r.lr}
                className={`rate ${lr === r.lr ? 'rate--on' : ''} ${tried[r.lr] ? (tried[r.lr].exploded ? 'rate--boom' : tried[r.lr].final < 3.5 ? 'rate--good' : 'rate--slow') : ''}`}
                onClick={() => setLr(r.lr)}
                disabled={running}
              >
                <strong>{r.lr}</strong>
                <small>{tried[r.lr] ? (tried[r.lr].exploded ? '💥 exploded' : tried[r.lr].final < 3.5 ? `✓ ${tried[r.lr].final.toFixed(2)}` : `🐌 ${tried[r.lr].final.toFixed(2)}`) : r.label}</small>
              </button>
            ))}
          </div>
          <LineChart values={hist.map((v) => (Number.isFinite(v) ? v : 999))} max={30} label={`Error over ${steps} steps at step size ${lr}`} />
          <button
            className="btn btn--gold btn--xl"
            disabled={running}
            onClick={() => {
              reset()
              setTimeout(() =>
                run(40, lr, (curve) => {
                  const final = curve[curve.length - 1]
                  setTried((t) => ({ ...t, [lr]: { final, exploded: !Number.isFinite(final) || final > curve[0], curve } }))
                }),
              )
            }}
          >
            🏋️ Train 40 steps at {lr}
          </button>
        </>
      )}
    </LabFrame>
  )
}

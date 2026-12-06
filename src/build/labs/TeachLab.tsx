import { useEffect, useRef, useState } from 'react'
import { LabFrame, UnderTheHood, type Coach } from '../LabFrame'
import { DrawPad, type DrawPadHandle } from '../DrawPad'
import { Bars, LineChart, PixelGrid } from '../viz'
import { argmax, Classifier, toGrid } from '../ml'
import type { LabProps } from './types'

const CLASSES = [
  { emoji: '⭕', name: 'circle' },
  { emoji: '✖️', name: 'cross' },
]
const NEED = 4
const STAGES = ['Collect examples', 'Train your model', 'Test it', 'Break it with bad data']

type Example = { id: number; grid: Float32Array; label: number; truth: number }
type Test = { grid: Float32Array; truth: number }

export function TeachLab({ lab, onExit, onFinish }: LabProps) {
  const [stage, setStage] = useState(0)
  const [examples, setExamples] = useState<Example[]>([])
  const [preview, setPreview] = useState<Float32Array | null>(null)
  const pad = useRef<DrawPadHandle>(null)

  // Training state. The model lives in a ref; React state holds what we draw.
  const model = useRef(new Classifier(2))
  const [weights, setWeights] = useState<Float32Array[]>(model.current.W.map((w) => w.slice()))
  const [losses, setLosses] = useState<number[]>([])
  const [acc, setAcc] = useState(0)
  const [training, setTraining] = useState(false)
  const [rounds, setRounds] = useState(0)

  // Testing.
  const [probs, setProbs] = useState<number[] | null>(null)
  const [tests, setTests] = useState<Test[]>([])
  const [testScore, setTestScore] = useState<number | null>(null)

  // Breaking.
  const [retrained, setRetrained] = useState<{ flipped: number; score: number } | null>(null)
  const [fixed, setFixed] = useState<number | null>(null)

  const count = (k: number) => examples.filter((e) => e.label === k).length
  const flipped = examples.filter((e) => e.label !== e.truth).length

  /** Runs real gradient descent, one round per frame, so you can watch the weights form. */
  const train = (rounds: number, fresh = false, then?: (m: Classifier) => void) => {
    if (fresh) {
      model.current = new Classifier(2)
      setLosses([])
    }
    const xs = examples.map((e) => e.grid)
    const ys = examples.map((e) => e.label)
    setTraining(true)
    let left = rounds
    const tick = () => {
      const steps = rounds > 10 ? 2 : 1
      const ls: number[] = []
      for (let s = 0; s < steps && left > 0; s++, left--) ls.push(model.current.epoch(xs, ys, 0.04))
      setLosses((l) => [...l, ...ls])
      setWeights(model.current.W.map((w) => w.slice()))
      setAcc(model.current.accuracy(xs, ys))
      if (left > 0) requestAnimationFrame(tick)
      else {
        setTraining(false)
        then?.(model.current)
      }
    }
    requestAnimationFrame(tick)
  }

  const scoreTests = (m: Classifier) => tests.filter((t) => argmax(m.probs(t.grid)) === t.truth).length

  // Keep the "what Papi sees" preview fresh when moving between stages.
  useEffect(() => {
    pad.current?.clear()
    setPreview(null)
    setProbs(null)
  }, [stage])

  const addExample = (label: number) => {
    const c = pad.current?.canvas()
    const grid = c && toGrid(c)
    if (!grid) return
    setExamples((ex) => [...ex, { id: Date.now(), grid, label, truth: label }])
    pad.current!.clear()
    setPreview(null)
  }

  const onStroke = () => {
    const c = pad.current?.canvas()
    const g = c && toGrid(c)
    setPreview(g || null)
    if (stage === 2 && g) setProbs(model.current.probs(g))
  }

  const recordTest = (truth: number) => {
    if (!preview) return
    const next = [...tests, { grid: preview, truth }]
    setTests(next)
    setTestScore(next.filter((t) => argmax(model.current.probs(t.grid)) === t.truth).length)
    pad.current?.clear()
    setPreview(null)
    setProbs(null)
  }

  // ---------- Coaching ----------
  const coach: Coach = (() => {
    if (stage === 0) {
      if (examples.length === 0 && !preview) return { pose: 'curious', text: 'Draw a circle or a cross in the box, then tell me which it is. You are making my training data!' }
      if (examples.length === 0 && preview) return { pose: 'investigating', text: 'See the little grid? That is all I get: 256 numbers, one per square. Now tell me what it is.' }
      if (count(0) < NEED || count(1) < NEED) return { pose: 'learning', text: `Great! Keep going. Draw them a bit differently each time: big, small, wobbly. Variety makes me smarter.` }
      return { pose: 'happy', text: `${examples.length} examples! That is a real dataset. Let's teach me with it.` }
    }
    if (stage === 1) {
      if (losses.length === 0) return { pose: 'thinking', text: 'My weights start at zero, so I know nothing. Tap Train to run one round: I guess every example, check my mistakes, and nudge the weights.' }
      if (acc < 1) return { pose: 'learning', text: `Round ${losses.length}. Watch the maps fill in: they are my weights. Indigo squares say "yes, this class", coral squares say "no".` }
      return { pose: 'proud', text: `I get all ${examples.length} of your examples right now, and the error line keeps falling. The maps are literally what I learned.` }
    }
    if (stage === 2) {
      if (tests.length === 0) return { pose: 'curious', text: 'Now draw a NEW one I have never seen. I will guess before you tell me. This is the exam!' }
      if (tests.length < 3) return { pose: testScore === tests.length ? 'happy' : 'oops', text: `${testScore} of ${tests.length} right so far. Try a tricky one: tiny, tilted, or in a corner.` }
      return { pose: 'proud', text: `I got ${testScore} of ${tests.length} of drawings I had never seen. That is learning from examples, not rules.` }
    }
    if (!retrained) {
      if (flipped === 0) return { pose: 'oops', text: 'Time to be naughty. Tap some of your examples to give them the WRONG label. This is what messy real-world data looks like.' }
      return { pose: 'investigating', text: `${flipped} wrong label${flipped === 1 ? '' : 's'}. Now retrain me from scratch on this data and see what happens.` }
    }
    if (fixed !== null) return { pose: 'happy', text: `Clean data back, and I am back to ${fixed} of ${tests.length}. Same code, same model: only the data changed.` }
    if (retrained.score < (testScore ?? 0)) return { pose: 'oops', text: `Ouch! I dropped from ${testScore} to ${retrained.score} of ${tests.length} on your test drawings. Garbage in, garbage out. Look how muddy my maps got.` }
    return { pose: 'thinking', text: `Still ${retrained.score} of ${tests.length}. I can survive a few bad labels. Flip more and retrain, and watch me crack.` }
  })()

  const ready =
    stage === 0 ? count(0) >= NEED && count(1) >= NEED : stage === 1 ? acc >= 0.9 && losses.length >= 5 && !training : stage === 2 ? tests.length >= 3 : retrained !== null && !training
  const goal =
    stage === 0
      ? `Draw and label ${NEED} of each (${CLASSES.map((c, k) => `${c.emoji} ${Math.min(count(k), NEED)}/${NEED}`).join(' · ')})`
      : stage === 1
        ? 'Train until Papi gets at least 90% of your examples right'
        : stage === 2
          ? `Test Papi on 3 new drawings (${tests.length}/3)`
          : flipped === 0
            ? 'Tap examples to give them the wrong label'
            : 'Retrain on the bad data'

  const next = () => {
    if (stage === 1) setRounds(losses.length)
    if (stage < STAGES.length - 1) return setStage(stage + 1)
    onFinish([
      `Drew ${examples.length} examples and labelled every one yourself`,
      `Trained ${rounds} rounds of gradient descent on 514 numbers`,
      `Papi passed ${testScore} of ${tests.length} of your test drawings`,
      retrained ? `With ${retrained.flipped} wrong labels it scored ${retrained.score} of ${tests.length}` : 'Saw how bad labels poison a model',
    ])
  }

  const Gallery = ({ flip }: { flip?: boolean }) => (
    <div className="gallery">
      {CLASSES.map((c, k) => (
        <div key={k} className="gallery-col">
          <strong>
            {c.emoji} labelled “{c.name}” <span>{count(k)}</span>
          </strong>
          <div className="gallery-items">
            {examples
              .filter((e) => e.label === k)
              .map((e) => (
                <button
                  key={e.id}
                  className={`gallery-item ${e.label !== e.truth ? 'gallery-item--bad' : ''}`}
                  disabled={!flip || training}
                  onClick={() => {
                    setExamples((ex) => ex.map((x) => (x.id === e.id ? { ...x, label: 1 - x.label } : x)))
                    setRetrained(null)
                    setFixed(null)
                  }}
                  aria-label={`${CLASSES[e.truth].name} drawing labelled ${c.name}${flip ? '. Tap to flip its label.' : ''}`}
                >
                  <PixelGrid values={e.grid} size={40} />
                  {e.label !== e.truth && <span className="gallery-bad">⚠️</span>}
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  )

  const WeightMaps = () => (
    <div className="weight-maps">
      {CLASSES.map((c, k) => (
        <div key={k} className="weight-map">
          <PixelGrid values={weights[k]} mode="weights" size={110} label={`Weights for ${c.name}`} />
          <small>
            {c.emoji} what “{c.name}” means to Papi
          </small>
        </div>
      ))}
    </div>
  )

  return (
    <LabFrame lab={lab} stages={STAGES} stage={stage} coach={coach} goal={goal} ready={ready} onNext={next} onExit={onExit}>
      {stage === 0 && (
        <>
          <div className="draw-row">
            <DrawPad ref={pad} onStroke={onStroke} hint={`Draw a ${CLASSES[0].emoji} or a ${CLASSES[1].emoji}`} />
            <div className="sees">
              <PixelGrid values={preview} size={96} label="What Papi sees: your drawing as 16 by 16 numbers" />
              <small>What Papi sees</small>
            </div>
          </div>
          <div className="label-row">
            {CLASSES.map((c, k) => (
              <button key={k} className="btn btn--ghost label-btn" disabled={!preview} onClick={() => addExample(k)}>
                It's a {c.emoji}
              </button>
            ))}
            <button className="btn-link btn-link--muted" disabled={!preview} onClick={() => (pad.current?.clear(), setPreview(null))}>
              Clear
            </button>
          </div>
          {examples.length > 0 && <Gallery />}
          <UnderTheHood title="Why does Papi only see a tiny grid?">
            <p>
              Your drawing is cropped to the ink, centred, and shrunk to 16×16 squares. Each square becomes a number from 0 (blank) to 1 (full ink). Those 256
              numbers are the only thing the model ever gets. Real image models do the same, just with millions of pixels.
            </p>
          </UnderTheHood>
        </>
      )}

      {stage === 1 && (
        <>
          <WeightMaps />
          <div className="train-stats">
            <LineChart values={losses} label={losses.length ? `Error: ${losses[losses.length - 1].toFixed(3)} (lower is better)` : 'Error: not trained yet'} />
            <div className="big-stat">
              <strong>{Math.round(acc * 100)}%</strong>
              <small>of your {examples.length} examples right</small>
            </div>
          </div>
          <div className="label-row">
            <button className="btn btn--gold" disabled={training} onClick={() => train(1)}>
              🏋️ Train 1 round
            </button>
            <button className="btn btn--ghost" disabled={training} onClick={() => train(30)}>
              ⏩ 30 rounds
            </button>
          </div>
          <UnderTheHood title="What happens in one round?">
            <ol>
              <li>Papi multiplies each of the 256 numbers by a weight and adds them up, once per class.</li>
              <li>Those scores become probabilities (softmax). The error is how unsure Papi was about the right answer.</li>
              <li>Every weight moves a tiny step in the direction that lowers the error. That is gradient descent.</li>
            </ol>
            <p>That is 2 × 256 weights + 2 biases = 514 numbers, all learned from your drawings.</p>
          </UnderTheHood>
        </>
      )}

      {stage === 2 && (
        <>
          <div className="draw-row">
            <DrawPad ref={pad} onStroke={onStroke} hint="Draw a new one" />
            <div className="sees">
              <PixelGrid values={preview} size={96} />
              <small>What Papi sees</small>
            </div>
          </div>
          {probs && (
            <div className="guess">
              <p className="guess-title">
                Papi guesses: <strong>{CLASSES[argmax(probs)].emoji} {CLASSES[argmax(probs)].name}</strong>
              </p>
              <Bars items={CLASSES.map((c, k) => ({ label: `${c.emoji} ${c.name}`, p: probs[k] }))} highlight={argmax(probs)} />
              <p className="guess-ask">What did you actually draw?</p>
              <div className="label-row">
                {CLASSES.map((c, k) => (
                  <button key={k} className="btn btn--ghost label-btn" onClick={() => recordTest(k)}>
                    A {c.emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tests.length > 0 && (
            <div className="test-strip" aria-label="Your test drawings">
              {tests.map((t, i) => {
                const ok = argmax(model.current.probs(t.grid)) === t.truth
                return (
                  <span key={i} className={`test-chip ${ok ? 'ok' : 'miss'}`}>
                    <PixelGrid values={t.grid} size={36} />
                    {ok ? '✓' : '✗'}
                  </span>
                )
              })}
            </div>
          )}
        </>
      )}

      {stage === 3 && (
        <>
          <p className="lab-note">Tap an example to flip its label. ⚠️ marks a lie.</p>
          <Gallery flip />
          <WeightMaps />
          <div className="label-row">
            <button
              className="btn btn--gold"
              disabled={training || flipped === 0}
              onClick={() => {
                setFixed(null)
                train(40, true, (m) => setRetrained({ flipped, score: scoreTests(m) }))
              }}
            >
              🔁 Retrain on this data
            </button>
            {retrained && flipped > 0 && (
              <button
                className="btn btn--ghost"
                disabled={training}
                onClick={() => {
                  const clean = examples.map((e) => ({ ...e, label: e.truth }))
                  setExamples(clean)
                  model.current = new Classifier(2)
                  setLosses([])
                  const xs = clean.map((e) => e.grid)
                  const ys = clean.map((e) => e.label)
                  const ls: number[] = []
                  for (let i = 0; i < 40; i++) ls.push(model.current.epoch(xs, ys, 0.04))
                  setLosses(ls)
                  setWeights(model.current.W.map((w) => w.slice()))
                  setFixed(scoreTests(model.current))
                }}
              >
                🧹 Clean the data
              </button>
            )}
          </div>
          {retrained && (
            <div className="compare">
              <div>
                <small>Clean data</small>
                <strong>
                  {testScore}/{tests.length}
                </strong>
              </div>
              <span aria-hidden>→</span>
              <div className={retrained.score < (testScore ?? 0) ? 'compare-bad' : ''}>
                <small>{retrained.flipped} bad labels</small>
                <strong>
                  {retrained.score}/{tests.length}
                </strong>
              </div>
            </div>
          )}
          <UnderTheHood title="Why does this matter?">
            <p>
              A model can only be as good as the examples it learns from. Real datasets have mislabelled photos, missing groups and biased samples, and the model
              learns those mistakes just as faithfully as the truth. That is why AI teams spend most of their time on data, not code.
            </p>
          </UnderTheHood>
        </>
      )}
    </LabFrame>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import type { CardProps } from './Cards'
import { MODEL, nextWords, knows, CORPUS } from './live/tinyLM'
import { GRID, START, accuracy, fruits, nearest, predict, rasterize, trainRound, type Fruit, type Stroke, type Weights } from './live/models'

const buzz = (ms: number | number[]) => navigator.vibrate?.(ms)

/* ------------------------------------------------------------------ */
/* Episode 1: a real tiny language model writes with you               */
/* ------------------------------------------------------------------ */

export function LiveWriterCard({ card, done, say }: CardProps<'liveWriter'>) {
  const [words, setWords] = useState<string[]>([])
  const [typed, setTyped] = useState('')
  const [added, setAdded] = useState(0)
  const [finished, setFinished] = useState(false)
  const [peek, setPeek] = useState(false)
  const { guesses, context } = useMemo(() => (words.length ? nextWords(words) : { guesses: [], context: [] }), [words])
  const ended = words[words.length - 1] === '.'
  const stuck = words.length > 0 && !ended && guesses.length === 0

  const push = (w: string, how: 'pick' | 'type' | 'papi') => {
    const word = w.toLowerCase().trim()
    if (!word) return
    buzz(12)
    const next = [...words, word]
    setWords(next)
    const n = words.length === 0 ? 0 : added + 1
    setAdded(n)
    if (how === 'type' && !knows(word)) {
      say('info', `Papi never read the word “${word}”, so it has no idea what comes next. A model only knows what it has read.`)
      return
    }
    if (!finished && (n >= card.goal || (word === '.' && n >= 2))) {
      setFinished(true)
      say('good', card.done)
      done(true)
    }
  }

  const papiPicks = () => {
    // Roll a dice weighted by the real probabilities, like a chatbot does.
    const total = guesses.reduce((s, g) => s + g.p, 0)
    let r = Math.random() * total
    const g = guesses.find((x) => (r -= x.p) < 0) ?? guesses[0]
    push(g.word, 'papi')
  }

  const sentences = useMemo(() => CORPUS.trim().split('\n').slice(0, 12), [])

  return (
    <div className="card-q live-writer">
      <h2 className="prompt">{card.prompt}</h2>
      <button className="brain-chip" onClick={() => setPeek((p) => !p)} aria-expanded={peek}>
        🧠 Papi’s tiny brain read {MODEL.sentences} sentences ({MODEL.words} words) <span>{peek ? 'hide' : 'peek'}</span>
      </button>
      {peek && (
        <div className="brain-peek">
          {sentences.map((s) => (
            <span key={s}>{s}</span>
          ))}
          <span>… and {MODEL.sentences - sentences.length} more</span>
        </div>
      )}

      <div className="predict-text live-text" aria-live="polite">
        {words.length === 0 ? <span className="live-placeholder">Pick a first word…</span> : words.map((w, i) => <span key={i} className="predict-word">{w === '.' ? '.' : `${i ? ' ' : ''}${w}`}</span>)}
        {!ended && <span className="predict-caret">▍</span>}
      </div>

      {words.length === 0 ? (
        <div className="chips">
          {card.starters.map((s) => (
            <button key={s} className="chip" onClick={() => push(s, 'pick')}>
              {s}
            </button>
          ))}
        </div>
      ) : ended ? (
        <p className="hint">Sentence finished ✓ You and a real model just wrote it together.</p>
      ) : stuck ? (
        <p className="hint">Papi is stuck: it never saw anything after “{words[words.length - 1]}”. Undo, or type a word it knows.</p>
      ) : (
        <>
          <p className="live-context">
            Papi looks at <strong>“{context.join(' ')}”</strong> and guesses what came next in what it read:
          </p>
          <div className="options options--3">
            {guesses.map((g) => (
              <button key={`${words.length}-${g.word}`} className="option option--bar" onClick={() => push(g.word, 'pick')}>
                <span>{g.word === '.' ? '. (end)' : g.word}</span>
                <span className="bar">
                  <span style={{ width: `${g.p}%` }} />
                  <small>{g.p}%</small>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {words.length > 0 && (
        <div className="live-tools">
          {!ended && !stuck && (
            <button className="btn btn--gold" onClick={papiPicks}>
              🎲 Let Papi pick
            </button>
          )}
          {!ended && (
            <form
              className="live-type"
              onSubmit={(e) => {
                e.preventDefault()
                push(typed, 'type')
                setTyped('')
              }}
            >
              <input value={typed} onChange={(e) => setTyped(e.target.value.replace(/\s/g, '').slice(0, 16))} placeholder="or type a word" aria-label="Type the next word" enterKeyHint="send" />
            </form>
          )}
          <button className="btn-link" onClick={() => setWords((w) => w.slice(0, -1))}>
            ↩ Undo
          </button>
          {ended && (
            <button className="btn-link" onClick={() => setWords([])}>
              ✍️ Write another
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Episode 2: teach a model with your own drawings                     */
/* ------------------------------------------------------------------ */

function Pad({ onStrokes, clearKey }: { onStrokes: (s: Stroke[]) => void; clearKey: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Stroke[]>([])
  const drawing = useRef(false)

  useEffect(() => {
    strokes.current = []
    const c = ref.current
    const g = c?.getContext('2d')
    if (c && g) g.clearRect(0, 0, c.width, c.height)
    onStrokes([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearKey])

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * 300, y: ((e.clientY - r.top) / r.height) * 220 }
  }
  const paint = () => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    g.clearRect(0, 0, 300, 220)
    g.lineCap = g.lineJoin = 'round'
    g.lineWidth = 9
    g.strokeStyle = '#4b32c3'
    for (const s of strokes.current) {
      g.beginPath()
      s.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
      if (s.length === 1) g.lineTo(s[0].x + 0.1, s[0].y)
      g.stroke()
    }
  }
  return (
    <canvas
      ref={ref}
      className="doodle-pad"
      width={300}
      height={220}
      onPointerDown={(e) => {
        ;(e.target as HTMLCanvasElement).setPointerCapture(e.pointerId)
        drawing.current = true
        strokes.current.push([pos(e)])
        paint()
      }}
      onPointerMove={(e) => {
        if (!drawing.current) return
        strokes.current[strokes.current.length - 1].push(pos(e))
        paint()
      }}
      onPointerUp={() => {
        drawing.current = false
        onStrokes([...strokes.current])
      }}
      onPointerCancel={() => (drawing.current = false)}
      aria-label="Drawing pad"
    />
  )
}

function Thumb({ v }: { v: Float32Array }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const img = g.createImageData(GRID, GRID)
    for (let i = 0; i < v.length; i++) {
      img.data[i * 4] = 75
      img.data[i * 4 + 1] = 50
      img.data[i * 4 + 2] = 195
      img.data[i * 4 + 3] = Math.round(v[i] * 255)
    }
    g.putImageData(img, 0, 0)
  }, [v])
  return <canvas ref={ref} width={GRID} height={GRID} className="doodle-thumb" />
}

export function DoodleCard({ card, done, say }: CardProps<'doodle'>) {
  const [examples, setExamples] = useState<Float32Array[][]>([[], []])
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [clearKey, setClearKey] = useState(0)
  const [guess, setGuess] = useState<{ pick: number; sure: number; v: Float32Array } | null>(null)
  const [tests, setTests] = useState(0)
  const teaching = examples[0].length < card.perClass ? 0 : examples[1].length < card.perClass ? 1 : null
  const cls = teaching !== null ? card.classes[teaching] : null

  const clear = () => setClearKey((k) => k + 1)

  const save = () => {
    const v = rasterize(strokes)
    if (!v || teaching === null) return
    buzz(15)
    const next = examples.map((e, i) => (i === teaching ? [...e, v] : e))
    setExamples(next)
    clear()
    if (teaching === 1 && next[1].length === card.perClass) say('info', `Papi has ${card.perClass * 2} examples now. Nobody wrote a single rule. Draw either shape and see what it learned!`)
  }

  const test = () => {
    const v = rasterize(strokes)
    if (!v) return
    const g = nearest(examples, v)
    setGuess({ ...g, v })
    buzz(20)
    const n = tests + 1
    setTests(n)
    if (n === 2) {
      say('good', card.done)
      done(true)
    }
  }

  const fix = (right: boolean) => {
    if (!guess) return
    if (!right) {
      const truth = 1 - guess.pick
      setExamples((ex) => ex.map((e, i) => (i === truth ? [...e, guess.v] : e)))
      say('info', `Thanks! Papi added your drawing to the ${card.classes[truth].label.toLowerCase()} examples. More examples, fewer mistakes. Try again!`)
    } else say('good', 'It learned that from just your drawings. That is machine learning.')
    setGuess(null)
    clear()
  }

  return (
    <div className="card-q doodle">
      <h2 className="prompt">{cls ? `Draw a ${cls.emoji} ${cls.label.toLowerCase()} (${examples[teaching!].length + 1} of ${card.perClass})` : card.prompt}</h2>
      <div className="doodle-wrap">
        <Pad onStrokes={setStrokes} clearKey={clearKey} />
        {guess && (
          <div className="doodle-guess">
            <span className="doodle-guess-emoji">{card.classes[guess.pick].emoji}</span>
            <strong>Papi thinks: {card.classes[guess.pick].label}</strong>
            <small>{guess.sure}% sure</small>
            <div className="doodle-guess-row">
              <button className="btn btn--primary" onClick={() => fix(true)}>
                ✓ Right
              </button>
              <button className="btn" onClick={() => fix(false)}>
                ✗ Wrong
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="doodle-actions">
        <button className="btn-link" onClick={clear} disabled={!strokes.length}>
          Clear
        </button>
        {teaching !== null ? (
          <button className="btn btn--gold" onClick={save} disabled={!strokes.length}>
            Teach Papi: this is a {cls!.label.toLowerCase()}
          </button>
        ) : (
          !guess && (
            <button className="btn btn--gold" onClick={test} disabled={!strokes.length}>
              🔮 What is it, Papi?
            </button>
          )
        )}
      </div>
      <div className="doodle-memory">
        {card.classes.map((c, i) => (
          <div key={c.label} className="doodle-memory-row">
            <span>
              {c.emoji} {c.label}
            </span>
            <div>
              {examples[i].map((v, j) => (
                <Thumb key={j} v={v} />
              ))}
              {Array.from({ length: Math.max(0, card.perClass - examples[i].length) }, (_, j) => (
                <span key={`e${j}`} className="doodle-thumb doodle-thumb--empty" />
              ))}
            </div>
          </div>
        ))}
        <p className="hint">This is everything Papi knows: your drawings, shrunk to 24 × 24 squares.</p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Episode 3: train a real model, give it an exam, then break it       */
/* ------------------------------------------------------------------ */

const TRAIN = fruits(16, 7)
const EXAM = fruits(8, 99)
const BAD: Fruit[] = fruits(24, 5)
  .filter((f) => f.label === 1)
  .map((f) => ({ ...f, label: 0 as const }))

const SX = (x: number) => 20 + x * 260
const SY = (y: number) => 200 - y * 180

/** Where the line between "apple" and "lemon" crosses the plot, for drawing. */
function boundary(w: Weights) {
  // predict = 0.5 where a·(x−.5)·8 + b·(y−.5)·8 + c·4 = 0
  const yAt = (x: number) => 0.5 - (w.a * (x - 0.5) * 8 + w.c * 4) / (w.b * 8 || 1e-6)
  return { x1: SX(0), y1: SY(yAt(0)), x2: SX(1), y2: SY(yAt(1)) }
}

export function LiveTrainCard({ card, done, say }: CardProps<'liveTrain'>) {
  const [w, setW] = useState<Weights>(START)
  const [round, setRound] = useState(0)
  const [stage, setStage] = useState<'train' | 'exam' | 'bad'>('train')
  const [examScore, setExamScore] = useState<number | null>(null)
  const data = stage === 'bad' ? TRAIN.concat(BAD) : TRAIN
  const acc = accuracy(w, TRAIN)
  const shown = stage === 'train' ? TRAIN : stage === 'exam' ? EXAM : data
  const line = boundary(w)

  const train = () => {
    buzz(15)
    const nw = trainRound(w, data)
    setW(nw)
    setRound((r) => r + 1)
    if (stage === 'train') {
      const a = accuracy(nw, TRAIN)
      say(a >= 90 ? 'good' : 'info', a >= 90 ? `Round ${round + 1}: ${a}% right. Papi is ready for the exam!` : `Round ${round + 1}: ${a}% right. Each round it nudges its knobs to fix mistakes.`)
    } else {
      const e = accuracy(nw, EXAM)
      say('try', `Exam score now: ${e}%. Wrong labels taught Papi wrong lessons.`)
    }
  }

  const exam = () => {
    buzz([20, 40, 20])
    const e = accuracy(w, EXAM)
    setExamScore(e)
    setStage('exam')
    say('good', `${e}% on fruit it has never seen! ${card.done}`)
    done(true)
  }

  return (
    <div className="card-q live-train">
      <h2 className="prompt">{stage === 'exam' ? '📝 The exam: new fruit Papi never saw' : stage === 'bad' ? '😈 Someone labelled lemons as apples…' : card.prompt}</h2>
      <svg className="fruit-plot" viewBox="0 0 300 220" role="img" aria-label="Fruit chart: redder to the right, longer to the top">
        <defs>
          <clipPath id="plot">
            <rect x="10" y="10" width="280" height="200" rx="14" />
          </clipPath>
        </defs>
        <rect x="10" y="10" width="280" height="200" rx="14" className="fruit-bg" />
        <g clipPath="url(#plot)">
          <polygon points={`${line.x1},${line.y1} ${line.x2},${line.y2} 300,-400 0,-400`} className={`fruit-side ${w.b >= 0 ? 'fruit-side--lemon' : 'fruit-side--apple'}`} />
          <polygon points={`${line.x1},${line.y1} ${line.x2},${line.y2} 300,600 0,600`} className={`fruit-side ${w.b >= 0 ? 'fruit-side--apple' : 'fruit-side--lemon'}`} />
          <line {...line} className="fruit-line" />
        </g>
        {shown.map((f, i) => {
          const right = (predict(w, f) >= 0.5 ? 1 : 0) === f.label
          const fake = stage === 'bad' && i >= TRAIN.length
          return (
            <g key={`${stage}-${i}`} className="fruit-dot" style={{ animationDelay: `${i * 20}ms` }}>
              <circle cx={SX(f.x)} cy={SY(f.y)} r="12" className={right ? 'fruit-ok' : 'fruit-bad'} />
              <text x={SX(f.x)} y={SY(f.y) + 5} textAnchor="middle" fontSize="15">
                {f.label === 0 && !fake ? '🍎' : '🍋'}
              </text>
              {fake && (
                <text x={SX(f.x) + 10} y={SY(f.y) - 8} fontSize="10">
                  🏷️
                </text>
              )}
            </g>
          )
        })}
        <text x="282" y="204" textAnchor="end" className="fruit-axis">→ redder · ↑ longer</text>
      </svg>

      <div className="live-tools live-tools--top">
        {stage === 'train' && (
          <button className="btn btn--gold" onClick={train}>
            🏋️ Train round {round + 1}
          </button>
        )}
        {stage === 'train' && acc >= 90 && (
          <button className="btn btn--primary" onClick={exam}>
            📝 Take the exam
          </button>
        )}
        {stage === 'exam' && (
          <button
            className="btn btn--gold"
            onClick={() => {
              setStage('bad')
              say('info', `${BAD.length} lemons have the wrong label: “apple”. Train Papi on them and watch the exam score.`)
            }}
          >
            😈 Sneak in bad examples
          </button>
        )}
        {stage === 'bad' && (
          <button className="btn btn--gold" onClick={train}>
            🏋️ Train on the bad data
          </button>
        )}
      </div>
      <div className="meter" role="meter" aria-valuenow={stage === 'exam' ? examScore ?? 0 : acc} aria-valuemin={0} aria-valuemax={100}>
        <div className="meter-fill" style={{ width: `${stage === 'train' ? acc : accuracy(w, EXAM)}%` }} />
        <span className="meter-label">
          {stage === 'train' ? `Practice score ${acc}%` : `Exam score ${accuracy(w, EXAM)}%`}
        </span>
      </div>
      <p className="hint">
        {stage === 'train'
          ? round === 0
            ? 'Papi starts with a random guess: everything on one side of the line is “lemon”. Red rings are mistakes.'
            : `Round ${round}. The line is Papi’s rule, and Papi moved it by itself.`
          : stage === 'exam'
            ? 'Green rings: right. Red rings: wrong. Nobody told Papi where to put the line.'
            : 'Papi trusts its examples completely. Watch what bad ones do.'}
      </p>

    </div>
  )
}

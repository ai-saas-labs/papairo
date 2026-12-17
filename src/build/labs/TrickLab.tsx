import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { mb, type Progress } from '../local'
import { classify, grab, loadVision, square, useCamera } from '../senses'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'start', chapter: 0 },
  { id: 'warm', chapter: 0 },
  { id: 'm1', chapter: 1 },
  { id: 'm2', chapter: 1 },
  { id: 'why', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

type Guess = { label: string; score: number }
type Snap = { img: string; guesses: Guess[]; note: string }
type Source = 'draw' | 'camera'

const SURE = 0.6

const TIPS: Record<Source, string[]> = {
  camera: ['🙈 Hide half of it with your hand', '🙃 Turn it upside down', '🔍 Hold it very close', '🌑 Cover the camera a little'],
  draw: ['➕ Add one line', '🎨 Change the colour', '🔄 Draw it again, bigger', '🧽 Rub out half of it'],
}

export function TrickLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const cam = useCamera()
  const [model, setModel] = useState<'none' | 'loading' | 'ready' | 'error'>('none')
  const [dl, setDl] = useState<Progress>({ loaded: 0, total: 0 })
  const [source, setSource] = useState<Source | null>(null)
  const [live, setLive] = useState<Guess[]>([])
  const [warm, setWarm] = useState<{ snap: Snap; right: boolean } | null>(null)
  const [base, setBase] = useState<Guess | null>(null)
  const [streak, setStreak] = useState(0)
  const [m1, setM1] = useState<Snap | null>(null)
  const [m2, setM2] = useState<Snap | null>(null)
  const [frozen, setFrozen] = useState<Snap | null>(null)
  const draw = useRef<HTMLCanvasElement>(null)
  const drawing = useRef<string | null>(null)
  const dirty = useRef(true)
  const looking = useRef(false)

  const getModel = async () => {
    setModel('loading')
    try {
      await loadVision(setDl)
      setModel('ready')
    } catch {
      setModel('error')
    }
  }

  const frame = (): HTMLCanvasElement | null => (source === 'draw' ? (draw.current ? square(draw.current) : null) : cam.video.current ? grab(cam.video.current) : null)

  // The AI looks twice a second and says what it sees. This is the heart of the lab.
  const watching = model === 'ready' && !!source && (source === 'draw' || cam.state === 'on') && ['warm', 'm1', 'm2'].includes(id) && !frozen
  useEffect(() => {
    if (!watching) return
    const t = setInterval(async () => {
      if (looking.current || (source === 'draw' && !dirty.current)) return
      const c = frame()
      if (!c) return
      looking.current = true
      dirty.current = false
      try {
        setLive(await classify(c, 3))
      } finally {
        looking.current = false
      }
    }, 500)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watching, source])

  // Mission 1: the label has to change from where it started, and stay changed for three looks.
  useEffect(() => {
    if (id !== 'm1' || m1 || !live[0]) return
    if (!base) return setBase(live[0])
    if (live[0].label !== base.label) {
      const n = streak + 1
      setStreak(n)
      if (n >= 3) {
        const c = frame()
        if (c) setM1({ img: c.toDataURL('image/jpeg', 0.7), guesses: live, note: `It changed its mind: “${base.label}” became “${live[0].label}”.` })
      }
    } else setStreak(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live])

  const snapNow = (note: string): Snap | null => {
    const c = frame()
    return c && live.length ? { img: c.toDataURL('image/jpeg', 0.7), guesses: live, note } : null
  }

  const top = live[0]
  const fooled = [warm && !warm.right ? warm.snap : null, m1, m2].filter(Boolean) as Snap[]

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'start') {
    pose = 'excited'
    say = 'This AI learned 1,000 kinds of things from a million photos. Your job today: fool it.'
    task = model !== 'ready' ? 'Download the AI (it runs on your device)' : !source ? 'Pick how you will show it things' : source === 'camera' && cam.state !== 'on' ? 'Turn on your camera' : undefined
    ready = model === 'ready' && (source === 'draw' || (source === 'camera' && cam.state === 'on'))
    win = 'The AI is ready. It will tell you what it sees, twice every second.'
    winIcon = '👀'
  } else if (id === 'warm') {
    pose = warm ? (warm.right ? 'proud' : 'oops') : 'curious'
    say = source === 'draw' ? 'Draw something simple, like a cup or a sun. Watch the label: that is the AI, guessing live.' : 'Hold up something everyday, like a cup, a banana or a shoe. Watch the label: that is the AI, guessing live.'
    task = !warm ? 'When you like the guess, tap “Is it right?”' : undefined
    ready = !!warm
    win = warm?.right ? `It knew! “${warm.snap.guesses[0].label}”, ${Math.round(warm.snap.guesses[0].score * 100)}% sure. Now, can you fool it?` : `It got it wrong, and it still sounded sure. Let’s do that on purpose.`
    winIcon = warm?.right ? '✅' : '🤭'
  } else if (id === 'm1') {
    pose = m1 ? 'proud' : 'investigating'
    say = m1 ? 'Mission done! A tiny change, and the AI saw something else.' : 'Mission 1: make it change its mind. Keep the same thing, but change one small thing about it.'
    task = !m1 ? `Change the label from “${base?.label ?? '…'}”` : undefined
    ready = !!m1
    win = m1?.note
    winIcon = '🎯'
  } else if (id === 'm2') {
    pose = m2 ? 'level-up' : 'investigating'
    say = m2 ? 'You fooled it! It was sure, and it was wrong.' : `Mission 2: the big one. Make it say something WRONG while it is at least ${SURE * 100}% sure.`
    task = !m2 ? `When the label is wrong and the bar is gold, tap “Caught it!”` : undefined
    ready = !!m2
    win = m2 ? `It said “${m2.guesses[0].label}”, ${Math.round(m2.guesses[0].score * 100)}% sure. Sure is not the same as right.` : ''
    winIcon = '🏆'
  } else if (id === 'why') {
    pose = 'learning'
    say = 'So why was it so easy to fool?'
    ready = true
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you found has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (id === 'warm' || id === 'm1') {
      setBase(null)
      setStreak(0)
    }
    setFrozen(null)
    if (!last) return next()
    onFinish([`Fooled a real image AI ${fooled.length} time${fooled.length === 1 ? '' : 's'}${source === 'draw' ? ' with your drawings' : ' with your camera'}`, m2 ? `Made it ${Math.round(m2.guesses[0].score * 100)}% sure of a wrong answer` : 'Made it change its mind', 'Learned that an image AI sees patterns, not meaning'])
  }

  const liveCard = (
    <div className={`seer ${top && top.score >= SURE ? 'seer--sure' : ''}`} aria-live="polite">
      <small>
        <i className="seer-dot" /> The AI sees
      </small>
      <strong>{frozen ? frozen.guesses[0].label : top ? top.label : source === 'draw' ? 'Start drawing…' : 'Looking…'}</strong>
      {(frozen?.guesses ?? live).map((g, k) => (
        <div key={k} className={`guess ${k === 0 ? 'guess--top' : ''}`}>
          <span>{k === 0 ? 'How sure' : g.label}</span>
          <i style={{ width: `${Math.max(4, g.score * 100)}%` }} />
          <b>{Math.round(g.score * 100)}%</b>
        </div>
      ))}
    </div>
  )

  const stage = source === 'draw' ? <DrawPad canvas={draw} saved={drawing} onChange={() => (dirty.current = true)} /> : (
    <div className="cam">
      <video ref={cam.attach} playsInline muted className="cam-video" />
      {cam.state !== 'on' && (
        <div className="cam-off">
          {cam.state === 'denied' ? (
            <p>The camera is blocked. Go back and pick Draw instead.</p>
          ) : (
            <button className="btn btn--gold btn--xl" onClick={cam.start} disabled={cam.state === 'asking'}>
              📷 Turn on my camera
            </button>
          )}
        </div>
      )}
    </div>
  )

  const tips = source && (
    <div className="trick-chips">
      {TIPS[source].map((t) => (
        <span key={t} className="tip">
          {t}
        </span>
      ))}
    </div>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'start' && (
        <>
          <div className="gate">
            <p className="gate-what">
              📦 <strong>A real image AI (MobileViT), about 6 MB</strong>
            </p>
            {model === 'none' && (
              <button className="btn btn--gold btn--xl" onClick={getModel}>
                Download to my browser
              </button>
            )}
            {model === 'loading' && (
              <div className="meter">
                <div className="meter-fill" style={{ width: `${dl.total ? (dl.loaded / dl.total) * 100 : 4}%` }} />
                <span className="meter-label">{dl.total ? `${mb(dl.loaded)} of ${mb(dl.total)}` : 'Starting…'}</span>
              </div>
            )}
            {model === 'error' && (
              <div className="gate-error">
                <p>The AI could not download. A school or office network sometimes blocks huggingface.co.</p>
                <button className="btn btn--ghost" onClick={getModel}>
                  Try again
                </button>
              </div>
            )}
            {model === 'ready' && <p>✅ Downloaded. It runs on your device: nothing you show it is uploaded.</p>}
          </div>
          {model === 'ready' && (
            <div className="options">
              <button className={`option ${source === 'draw' ? 'chosen' : ''}`} onClick={() => setSource('draw')}>
                <span className="option-emoji">✏️</span>
                <span>Draw</span>
              </button>
              <button
                className={`option ${source === 'camera' ? 'chosen' : ''}`}
                onClick={() => {
                  setSource('camera')
                  if (cam.state === 'off') cam.start()
                }}
              >
                <span className="option-emoji">📷</span>
                <span>Camera</span>
              </button>
            </div>
          )}
        </>
      )}

      {['warm', 'm1', 'm2'].includes(id) && (
        <>
          {id !== 'warm' && (
            <div className="missions">
              <span className={`mission ${id === 'm1' ? 'mission--now' : m1 ? 'mission--done' : ''}`}>{m1 ? '⭐' : '1'} Change its mind</span>
              <span className={`mission ${id === 'm2' ? 'mission--now' : m2 ? 'mission--done' : ''}`}>{m2 ? '⭐' : '2'} Sure and wrong</span>
            </div>
          )}
          <div className="trick-stage">
            {liveCard}
            {stage}
          </div>

          {id === 'warm' && !warm && (
            <>
              {!frozen ? (
                <button className="btn btn--primary btn--xl" disabled={!top} onClick={() => setFrozen(snapNow(''))}>
                  🤔 Is it right?
                </button>
              ) : (
                <div className="judge">
                  <button className="btn btn--ghost" onClick={() => setWarm({ snap: { ...frozen, note: 'It got your thing right.' }, right: true })}>
                    ✅ Yes, right
                  </button>
                  <button className="btn btn--ghost" onClick={() => setWarm({ snap: { ...frozen, note: `It said “${frozen.guesses[0].label}”, and that was wrong.` }, right: false })}>
                    ❌ No, wrong
                  </button>
                </div>
              )}
            </>
          )}

          {id === 'm1' && !m1 && (
            <>
              <p className="lab-note">{base ? `Now it says “${base.label}”. ${streak ? 'It’s changing…' : 'Try one of these:'}` : 'Watching…'}</p>
              {tips}
            </>
          )}

          {id === 'm2' && !m2 && (
            <>
              {!frozen ? (
                <button className={`btn btn--xl ${top && top.score >= SURE ? 'btn--gold' : 'btn--disabled'}`} disabled={!top || top.score < SURE} onClick={() => setFrozen(snapNow(''))}>
                  🎯 Caught it! {top ? `(${Math.round(top.score * 100)}% sure)` : ''}
                </button>
              ) : (
                <div className="judge">
                  <button className="btn btn--ghost" onClick={() => setM2({ ...frozen, note: `It said “${frozen.guesses[0].label}”, ${Math.round(frozen.guesses[0].score * 100)}% sure, and it was wrong.` })}>
                    ❌ Yes, that’s wrong
                  </button>
                  <button className="btn btn--ghost" onClick={() => setFrozen(null)}>
                    ↺ Oops, it’s right
                  </button>
                </div>
              )}
              {tips}
            </>
          )}
        </>
      )}

      {id === 'why' && (
        <>
          <ol className="snaps">
            {fooled.map((s, i) => (
              <li key={i} className="snap snap--wrong">
                <img src={s.img} alt="" />
                <div>
                  <div className="guess guess--top">
                    <span>{s.guesses[0].label}</span>
                    <i style={{ width: `${s.guesses[0].score * 100}%` }} />
                    <b>{Math.round(s.guesses[0].score * 100)}%</b>
                  </div>
                  <p className="snap-why">{s.note}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="why-card">
            <p>
              <b>👀 It only sees patterns.</b> Colours, edges and shapes. It has no idea what a thing is or what it is for.
            </p>
            <p>
              <b>📚 It only knows its photos.</b> {source === 'draw' ? 'It learned from photos, not drawings, so a drawing looks strange to it.' : 'Hide part, turn it, or change the light, and the patterns no longer match its photos.'}
            </p>
            <p>
              <b>🎲 It must always pick one of its 1,000 things.</b> It can’t say “I don’t know”, so it picks the closest, and the percentage only says how close.
            </p>
          </div>
        </>
      )}

      {id === 'learned' && (
        <Learned term="Patterns, not meaning">
          An image AI matches patterns it saw in training. That is why it can be fooled, and why a high percentage does not mean it is right. Self-driving cars and face unlock have to be tested against exactly these tricks.
        </Learned>
      )}
    </LabShell>
  )
}

const COLORS = ['#15195c', '#ff7f6e', '#3fbf98', '#4b32c3', '#ffc83d', '#8a5a2b']

/** A finger-friendly drawing pad. White paper, thick pens, so the AI has something clear to look at. */
function DrawPad({ canvas, saved, onChange }: { canvas: React.RefObject<HTMLCanvasElement | null>; saved: React.RefObject<string | null>; onChange: () => void }) {
  const [color, setColor] = useState(COLORS[0])
  const drawing = useRef(false)
  const lastPt = useRef<{ x: number; y: number } | null>(null)

  const clear = () => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    onChange()
  }
  const wipe = () => {
    clear()
    saved.current = null
  }
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    clear()
    // Bring back the drawing from the step before, so the learner can keep working on it.
    if (saved.current) {
      const img = new Image()
      img.onload = () => {
        c.getContext('2d')!.drawImage(img, 0, 0)
        onChange()
      }
      img.src = saved.current
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * 280, y: ((e.clientY - r.top) / r.height) * 280 }
  }
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.strokeStyle = color
    ctx.lineWidth = 12
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
    onChange()
  }

  return (
    <div className="pad">
      <canvas
        ref={canvas}
        width={280}
        height={280}
        className="pad-canvas"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drawing.current = true
          lastPt.current = pt(e)
          line(lastPt.current, lastPt.current)
        }}
        onPointerMove={(e) => {
          if (!drawing.current || !lastPt.current) return
          const p = pt(e)
          line(lastPt.current, p)
          lastPt.current = p
        }}
        onPointerUp={(e) => {
          drawing.current = false
          saved.current = e.currentTarget.toDataURL('image/png')
        }}
        onPointerCancel={() => (drawing.current = false)}
        aria-label="Drawing pad"
      />
      <div className="pad-tools">
        {COLORS.map((c) => (
          <button key={c} className={`pad-color ${c === color ? 'pad-color--on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Pen colour ${c}`} />
        ))}
        <button className="pad-clear" onClick={wipe}>
          🧽 Clear
        </button>
      </div>
    </div>
  )
}

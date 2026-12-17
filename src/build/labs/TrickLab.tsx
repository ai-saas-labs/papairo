import { useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { mb, type Progress } from '../local'
import { classify, grab, loadVision, useCamera } from '../senses'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'start', chapter: 0 },
  { id: 'name', chapter: 0 },
  { id: 'trick', chapter: 1 },
  { id: 'why', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const TRICKS = [
  { id: 'hide', emoji: '🙈', label: 'Hide half of it', why: 'With half hidden, the patterns it learned are missing, so it matches whatever pattern is left.' },
  { id: 'flip', emoji: '🙃', label: 'Turn it upside down', why: 'Most photos it learned from were the right way up. Upside down, the shapes look new to it.' },
  { id: 'close', emoji: '🔍', label: 'Very close up', why: 'Close up, it sees texture and colour, not the whole shape. Lots of things share textures.' },
  { id: 'dark', emoji: '🌑', label: 'In the dark', why: 'In the dark the colours and edges fade, and those are the patterns it relies on.' },
  { id: 'odd', emoji: '🧸', label: 'Something unusual', why: 'It only knows 1,000 kinds of things. Show it something else, and it still has to pick one of those 1,000.' },
]

type Snap = { img: string; guesses: { label: string; score: number }[]; trick?: string; right?: boolean }

export function TrickLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const cam = useCamera()
  const [model, setModel] = useState<'none' | 'loading' | 'ready' | 'error'>('none')
  const [dl, setDl] = useState<Progress>({ loaded: 0, total: 0 })
  const [snaps, setSnaps] = useState<Snap[]>([])
  const [trick, setTrick] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const getModel = async () => {
    setModel('loading')
    try {
      await loadVision(setDl)
      setModel('ready')
    } catch {
      setModel('error')
    }
  }

  const look = async (c: HTMLCanvasElement | null) => {
    if (!c) return
    setBusy(true)
    try {
      const guesses = await classify(c, 3)
      setSnaps((s) => [{ img: c.toDataURL('image/jpeg', 0.7), guesses, trick: id === 'trick' ? (trick ?? undefined) : undefined }, ...s])
    } finally {
      setBusy(false)
    }
  }
  const snap = () => cam.video.current && look(grab(cam.video.current))
  const upload = (f: File | undefined) => {
    if (!f) return
    const img = new Image()
    img.onload = () => {
      look(grab(img, false))
      URL.revokeObjectURL(img.src)
    }
    img.src = URL.createObjectURL(f)
  }
  const judge = (i: number, right: boolean) => setSnaps((s) => s.map((x, j) => (j === i ? { ...x, right } : x)))

  const phase = (s: Snap) => (id === 'name' ? !s.trick : !!s.trick)
  const mine = snaps.filter(phase)
  const rightOnes = snaps.filter((s) => !s.trick && s.right).length
  const fooled = snaps.filter((s) => s.trick && s.right === false)
  const sureAndWrong = fooled.filter((s) => s.guesses[0].score >= 0.3)

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'start') {
    pose = 'investigating'
    say = 'This is a real image AI. It learned from over a million photos of 1,000 kinds of things. Let’s load it.'
    task = model !== 'ready' ? 'Download the image AI' : 'Turn on your camera, or use a photo'
    ready = model === 'ready'
    win = 'Loaded, and it runs on your device. Nothing you show it is uploaded.'
    winIcon = '📦'
  } else if (id === 'name') {
    pose = 'curious'
    say = 'Show it everyday things: a cup, a banana, a keyboard, a shoe. Snap each one.'
    task = `Find 2 things it gets right (${Math.min(rightOnes, 2)} of 2)`
    ready = rightOnes >= 2
    win = 'Pretty good! The percentage is how sure it is. Now let’s see if being sure means being right.'
  } else if (id === 'trick') {
    pose = fooled.length ? 'excited' : 'investigating'
    say = 'Your turn to be sneaky. Pick a trick, show something, and snap it. Can you fool it?'
    task = !trick ? 'Pick a trick' : 'Fool the AI once'
    ready = fooled.length >= 1
    win = fooled.length ? `Fooled! It said “${fooled[0].guesses[0].label}”, ${Math.round(fooled[0].guesses[0].score * 100)}% sure. Try another trick if you like.` : ''
    winIcon = '🪄'
  } else if (id === 'why') {
    pose = 'learning'
    say = 'Here is why each trick worked.'
    ready = true
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you found has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Snapped ${snaps.length} pictures with a real image AI`, `Fooled it ${fooled.length} time${fooled.length === 1 ? '' : 's'}${sureAndWrong.length ? `, ${sureAndWrong.length} of them while it was fairly sure` : ''}`, 'Learned that an AI sees patterns, not meaning'])
  }

  const source = (
    <>
      <div className="cam">
        <video ref={cam.attach} playsInline muted className="cam-video" />
        {cam.state !== 'on' && (
          <div className="cam-off">
            {cam.state === 'denied' ? (
              <p>The camera is blocked. You can use photos instead.</p>
            ) : (
              <button className="btn btn--gold btn--xl" onClick={cam.start} disabled={cam.state === 'asking'}>
                📷 Turn on my camera
              </button>
            )}
            <small>Your camera stays on this device.</small>
          </div>
        )}
      </div>
      <div className="snap-row">
        {cam.state === 'on' && (
          <button className="btn btn--primary btn--xl" onClick={snap} disabled={busy || (id === 'trick' && !trick)}>
            {busy ? 'Looking…' : '📸 Snap'}
          </button>
        )}
        <button className="btn-link" onClick={() => file.current?.click()} disabled={busy || (id === 'trick' && !trick)}>
          🖼️ Use a photo instead
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
    </>
  )

  const snapList = (list: Snap[], judgeable: boolean) => (
    <ol className="snaps">
      {list.map((s) => {
        const i = snaps.indexOf(s)
        const t = TRICKS.find((x) => x.id === s.trick)
        return (
          <li key={i} className={`snap ${s.right === false ? 'snap--wrong' : s.right ? 'snap--right' : ''}`}>
            <img src={s.img} alt="" />
            <div>
              {t && (
                <small>
                  {t.emoji} {t.label}
                </small>
              )}
              {s.guesses.map((g, k) => (
                <div key={k} className={`guess ${k === 0 ? 'guess--top' : ''}`}>
                  <span>{g.label}</span>
                  <i style={{ width: `${Math.max(4, g.score * 100)}%` }} />
                  <b>{Math.round(g.score * 100)}%</b>
                </div>
              ))}
              {judgeable && s.right === undefined && (
                <div className="judge judge--small">
                  <button onClick={() => judge(i, true)}>✅ Right</button>
                  <button onClick={() => judge(i, false)}>❌ Wrong</button>
                </div>
              )}
              {id === 'why' && t && <p className="snap-why">{t.why}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'start' && (
        <div className="gate">
          <p className="gate-what">
            📦 <strong>A real image AI (MobileViT)</strong>
          </p>
          {model === 'none' && (
            <button className="btn btn--gold btn--xl" onClick={getModel}>
              Download to my browser (about 6 MB)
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
              <p>The model could not download. A school or office network sometimes blocks huggingface.co.</p>
              <button className="btn btn--ghost" onClick={getModel}>
                Try again
              </button>
            </div>
          )}
          {model === 'ready' && <p>✅ Ready.</p>}
        </div>
      )}

      {id === 'name' && (
        <>
          {source}
          {snapList(mine, true)}
        </>
      )}

      {id === 'trick' && (
        <>
          <div className="trick-chips">
            {TRICKS.map((t) => (
              <button key={t.id} className={`rule-chip ${trick === t.id ? 'rule-chip--on' : ''}`} onClick={() => setTrick(t.id)}>
                {t.emoji} {t.label}
              </button>
            ))}
          </div>
          {source}
          {snapList(mine, true)}
        </>
      )}

      {id === 'why' && snapList(fooled, false)}

      {id === 'learned' && (
        <Learned term="Patterns, not meaning">
          An image AI matches patterns of colour, edges and shape that it saw in training. It does not know what a cup is for. That is why it can be fooled, and why a high percentage does not mean it is right.
        </Learned>
      )}
    </LabShell>
  )
}

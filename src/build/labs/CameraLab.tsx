import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { mb, type Progress } from '../local'
import { grab, loadVision, pixelFeatures, seeFeatures, useCamera, vote } from '../senses'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'start', chapter: 0 },
  { id: 'guess', chapter: 0 },
  { id: 'collect', chapter: 1 },
  { id: 'train', chapter: 1 },
  { id: 'live', chapter: 2 },
  { id: 'break', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

type L = 'up' | 'down'
const LABELS: L[] = ['up', 'down']
const NAME: Record<L, string> = { up: '👍 Thumbs up', down: '👎 Thumbs down' }
const NEED = 15

type Ex = { label: L; f: Float32Array; thumb: string; round: number }

export function CameraLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const cam = useCamera()
  const [eyes, setEyes] = useState<'none' | 'loading' | 'model' | 'pixels'>('none')
  const [dl, setDl] = useState<Progress>({ loaded: 0, total: 0 })
  const [examples, setExamples] = useState<Ex[]>([])
  const [trained, setTrained] = useState<Ex[]>([])
  const [training, setTraining] = useState(0)
  const [holding, setHolding] = useState<L | null>(null)
  const [scores, setScores] = useState<Record<L, number> | null>(null)
  const [seen, setSeen] = useState<Record<L, boolean>>({ up: false, down: false })
  const [round, setRound] = useState(1)
  const [confused, setConfused] = useState<boolean | null>(null)
  const busy = useRef(false)

  const features = async (c: HTMLCanvasElement) => (eyes === 'model' ? seeFeatures(c) : pixelFeatures(c))

  const getEyes = async () => {
    setEyes('loading')
    try {
      await loadVision(setDl)
      setEyes('model')
    } catch {
      setEyes('pixels')
    }
  }

  // Hold a button to add examples, about four a second.
  useEffect(() => {
    if (!holding) return
    const t = setInterval(async () => {
      if (busy.current || !cam.video.current) return
      const c = grab(cam.video.current)
      if (!c) return
      busy.current = true
      try {
        const f = await features(c)
        const small = document.createElement('canvas')
        small.width = small.height = 48
        small.getContext('2d')!.drawImage(c, 0, 0, 48, 48)
        setExamples((ex) => [...ex, { label: holding, f, thumb: small.toDataURL('image/jpeg', 0.6), round }])
      } finally {
        busy.current = false
      }
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holding, round, eyes])

  // Guess live, a few times a second, with whatever has been trained so far.
  const guessing = id === 'guess' || id === 'live' || id === 'break'
  useEffect(() => {
    if (!guessing || cam.state !== 'on') return
    const t = setInterval(async () => {
      if (busy.current || !cam.video.current) return
      if (!trained.length) {
        // Nothing learned yet: a coin toss, shown honestly.
        const up = Math.random()
        setScores({ up, down: 1 - up })
        return
      }
      const c = grab(cam.video.current)
      if (!c) return
      busy.current = true
      try {
        const s = vote(trained, await features(c), LABELS)
        setScores(s)
        if (id === 'live') LABELS.forEach((l) => s[l] >= 0.8 && setSeen((x) => (x[l] ? x : { ...x, [l]: true })))
      } finally {
        busy.current = false
      }
    }, 350)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guessing, cam.state, trained, id, eyes])

  const train = () => {
    setTraining(0.01)
    const n = examples.length
    let i = 0
    const t = setInterval(() => {
      i += Math.max(1, Math.ceil(n / 25))
      setTraining(Math.min(1, i / n))
      if (i >= n) {
        clearInterval(t)
        setTrained(examples)
      }
    }, 40)
  }

  const count = (l: L, r?: number) => examples.filter((e) => e.label === l && (r === undefined || e.round === r)).length
  const top = scores ? (scores.up >= scores.down ? 'up' : 'down') : null

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'start') {
    pose = 'excited'
    say = 'You are going to train a real image AI, right here in your browser. First, give Papi eyes.'
    task = cam.state !== 'on' ? 'Turn on your camera' : eyes === 'none' || eyes === 'loading' ? 'Download Papi’s eyes' : undefined
    ready = cam.state === 'on' && (eyes === 'model' || eyes === 'pixels')
    win = eyes === 'model' ? 'Papi can see shapes and colours now. But it doesn’t know your signs yet.' : 'The download didn’t work, so Papi will use simple eyes: tiny grey dots. It still learns, just less well.'
    winIcon = '👀'
  } else if (id === 'guess') {
    pose = 'oops'
    say = 'Show Papi a thumbs up. What does it say?'
    task = 'Watch the guess for a few seconds'
    ready = true
    cta = 'It’s just guessing!'
  } else if (id === 'collect') {
    pose = 'building'
    say = 'Teach it. Hold the button while you show the sign. Move your hand around a little.'
    task = `Add at least ${NEED} of each (👍 ${count('up')} · 👎 ${count('down')})`
    ready = count('up') >= NEED && count('down') >= NEED && !holding
    win = `${examples.length} examples. Each one is a picture plus the right answer. That is called training data.`
    winIcon = '🗂️'
  } else if (id === 'train') {
    pose = training >= 1 ? 'proud' : 'learning'
    say = 'Now press Train. Papi will study every example you gave it.'
    task = 'Press Train'
    ready = training >= 1
    win = 'Trained! Papi now compares what it sees with your examples, and picks the closest match.'
    winIcon = '🎓'
  } else if (id === 'live') {
    pose = seen.up && seen.down ? 'proud' : 'curious'
    say = 'Show both signs again. Is Papi right this time?'
    task = `Get Papi to see both signs (${seen.up ? '✓' : '○'} 👍 · ${seen.down ? '✓' : '○'} 👎)`
    ready = seen.up && seen.down
    win = 'It works, live! A few seconds ago it was guessing at random. Your examples made the difference.'
  } else if (id === 'break') {
    pose = confused === null ? 'investigating' : 'building'
    say = confused === null ? 'Now try to confuse it. Use your other hand, or move far from the camera.' : 'Fix it the way real AI teams do: give it examples of the case it got wrong.'
    task = confused === null ? 'Try it, then tell me what happened' : `Add 5 more of each with your other hand, then train again (👍 ${count('up', 2)} · 👎 ${count('down', 2)})`
    ready = confused === false || (count('up', 2) >= 5 && count('down', 2) >= 5 && trained.length === examples.length && !holding)
    win = confused === false ? 'Still right! Your examples were already varied. Varied examples are what make an AI strong.' : 'Fixed! It failed because it had never seen that hand. More varied examples made it smarter.'
    winIcon = '🩹'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you just did has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Trained a ${eyes === 'model' ? 'real image model' : 'simple image model'} on ${examples.length} of your own examples`, confused ? 'Found a blind spot and fixed it with more varied examples' : 'Your model held up when you tried to confuse it', 'Everything ran in your browser. No picture left your device.'])
  }

  const camBox = (
    <div className="cam">
      <video ref={cam.attach} playsInline muted className="cam-video" />
      {cam.state !== 'on' && (
        <div className="cam-off">
          {cam.state === 'denied' ? (
            <p>The camera is blocked. Allow it in your browser’s address bar, then try again.</p>
          ) : (
            <button className="btn btn--gold btn--xl" onClick={cam.start} disabled={cam.state === 'asking'}>
              📷 Turn on my camera
            </button>
          )}
          <small>Your camera stays on this device. Nothing is uploaded.</small>
        </div>
      )}
      {guessing && scores && cam.state === 'on' && (
        <div className="cam-guess">
          <b>{!trained.length ? '🎲 Random guess: ' : ''}{NAME[top!]}</b>
          {LABELS.map((l) => (
            <div key={l} className="meter meter--thin">
              <div className={`meter-fill meter-fill--${l}`} style={{ width: `${Math.round(scores[l] * 100)}%` }} />
              <span className="meter-label">
                {NAME[l]} {Math.round(scores[l] * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  const recorders = (
    <div className="hold-row">
      {LABELS.map((l) => (
        <button
          key={l}
          className={`hold-btn ${holding === l ? 'hold-btn--on' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault()
            setHolding(l)
          }}
          onPointerUp={() => setHolding(null)}
          onPointerLeave={() => setHolding(null)}
          onContextMenu={(e) => e.preventDefault()}
          disabled={cam.state !== 'on'}
        >
          <span className="hold-emoji">{l === 'up' ? '👍' : '👎'}</span>
          <span>Hold to add</span>
          <b>{count(l)}</b>
        </button>
      ))}
    </div>
  )

  const thumbs = (
    <div className="thumbs">
      {LABELS.map((l) => (
        <div key={l} className="thumb-row">
          <span>{l === 'up' ? '👍' : '👎'}</span>
          <div>
            {examples
              .filter((e) => e.label === l)
              .slice(-24)
              .map((e, i) => (
                <img key={i} src={e.thumb} alt="" />
              ))}
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id !== 'learned' && id !== 'train' && camBox}

      {id === 'start' && cam.state === 'on' && eyes !== 'model' && eyes !== 'pixels' && (
        <div className="gate">
          <p className="gate-what">
            📦 <strong>Papi’s eyes: a small real image AI (MobileViT)</strong>
          </p>
          <p>It already knows shapes and colours from 1,000 kinds of things. You will teach it your two signs.</p>
          {eyes === 'none' ? (
            <button className="btn btn--gold btn--xl" onClick={getEyes}>
              Download to my browser (about 6 MB)
            </button>
          ) : (
            <div className="meter">
              <div className="meter-fill" style={{ width: `${dl.total ? (dl.loaded / dl.total) * 100 : 4}%` }} />
              <span className="meter-label">{dl.total ? `${mb(dl.loaded)} of ${mb(dl.total)}` : 'Starting…'}</span>
            </div>
          )}
        </div>
      )}

      {(id === 'collect' || (id === 'break' && confused === true)) && (
        <>
          {recorders}
          {thumbs}
        </>
      )}

      {id === 'break' && confused === true && count('up', 2) >= 5 && count('down', 2) >= 5 && trained.length !== examples.length && (
        <button className="btn btn--primary btn--xl" onClick={() => setTrained(examples)}>
          🎓 Train again
        </button>
      )}

      {id === 'break' && confused === null && (
        <div className="judge">
          <button
            className="btn btn--ghost"
            onClick={() => {
              setConfused(true)
              setRound(2)
            }}
          >
            😵 It got confused
          </button>
          <button className="btn btn--ghost" onClick={() => setConfused(false)}>
            💪 Still right
          </button>
        </div>
      )}

      {id === 'train' && (
        <>
          {thumbs}
          {training === 0 ? (
            <button className="btn btn--gold btn--xl" onClick={train}>
              🎓 Train
            </button>
          ) : (
            <div className="meter">
              <div className="meter-fill" style={{ width: `${training * 100}%` }} />
              <span className="meter-label">{training < 1 ? `Studying example ${Math.round(training * examples.length)} of ${examples.length}…` : `Studied all ${examples.length} examples`}</span>
            </div>
          )}
        </>
      )}

      {id === 'learned' && (
        <Learned term="Training data">
          Examples with the right answers. The AI learns only from them, so it is only as good as they are. If a case is missing, like your other hand, the AI fails there, until you add it.
        </Learned>
      )}
    </LabShell>
  )
}

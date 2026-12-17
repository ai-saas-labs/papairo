import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { soundFeatures, useMic, vote, type Sound } from '../senses'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'try', chapter: 0 },
  { id: 'record', chapter: 1 },
  { id: 'game', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

type W = 'go' | 'stop'
const WORDS: W[] = ['go', 'stop']
const NEED = 3
/** Where the star sits on the track, in percent. */
const STAR: [number, number] = [68, 84]

/** A sound drawn as a picture: time goes across, pitch goes up, brighter means louder. */
function SoundPic({ s, big }: { s: Sound; big?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const cols = s.grid.length
    const rows = s.grid[0].length
    const flat = s.grid.flat()
    const lo = Math.min(...flat)
    const hi = Math.max(...flat)
    const cw = c.width / cols
    const rh = c.height / rows
    s.grid.forEach((col, x) =>
      col.forEach((v, y) => {
        const t = hi > lo ? (v - lo) / (hi - lo) : 0
        ctx.fillStyle = `hsl(${255 - t * 210}, 85%, ${18 + t * 55}%)`
        ctx.fillRect(x * cw, c.height - (y + 1) * rh, cw + 0.5, rh + 0.5)
      }),
    )
  }, [s])
  return <canvas ref={ref} width={big ? 240 : 72} height={big ? 96 : 40} className="soundpic" />
}

export function VoiceLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const mic = useMic()
  const [tryHeard, setTryHeard] = useState<Sound | null | 'quiet'>(null)
  const [recs, setRecs] = useState<{ word: W; s: Sound }[]>([])
  const [recording, setRecording] = useState<W | 'try' | null>(null)
  const [level, setLevel] = useState(0)
  // The game.
  const [pos, setPos] = useState(0)
  const [moving, setMoving] = useState(false)
  const [heard, setHeard] = useState<{ word: W; sure: number } | null>(null)
  const [listening, setListening] = useState(false)
  const [result, setResult] = useState<'won' | 'missed' | null>(null)
  const [wins, setWins] = useState(0)
  const stopListen = useRef(false)
  const posRef = useRef(0)
  const movingRef = useRef(false)
  posRef.current = pos
  movingRef.current = moving

  // The live loudness bar.
  useEffect(() => {
    if (mic.state !== 'on') return
    const t = setInterval(() => setLevel(mic.level()), 60)
    return () => clearInterval(t)
  }, [mic.state, mic])

  const rec = async (w: W | 'try') => {
    setRecording(w)
    const s = await mic.record(1300)
    setRecording(null)
    const ok = s && s.loud > 8
    if (w === 'try') return setTryHeard(ok ? s : 'quiet')
    if (ok) setRecs((r) => [...r, { word: w, s }])
    else setTryHeard('quiet')
  }

  const examples = recs.map((r) => ({ label: r.word, f: soundFeatures(r.s) }))
  const count = (w: W) => recs.filter((r) => r.word === w).length

  // Papi walks while moving.
  useEffect(() => {
    if (!moving) return
    const t = setInterval(() => {
      const p = posRef.current
      if (p >= 100) {
        setMoving(false)
        setResult('missed')
      } else setPos(Math.min(100, p + 0.8))
    }, 50)
    return () => clearInterval(t)
  }, [moving])

  const listen = async () => {
    stopListen.current = false
    setListening(true)
    while (!stopListen.current) {
      const s = await mic.nextWord(() => stopListen.current)
      if (!s || stopListen.current) break
      const v = vote(examples, soundFeatures(s), WORDS, 3)
      const word: W = v.go >= v.stop ? 'go' : 'stop'
      setHeard({ word, sure: Math.max(v.go, v.stop) })
      if (word === 'go') {
        if (!movingRef.current && posRef.current < 100) setMoving(true)
      } else if (movingRef.current) {
        setMoving(false)
        const p = posRef.current
        const won = p >= STAR[0] && p <= STAR[1]
        setResult(won ? 'won' : 'missed')
        if (won) setWins((n) => n + 1)
      }
      await new Promise((r) => setTimeout(r, 250))
    }
    setListening(false)
  }
  useEffect(
    () => () => {
      stopListen.current = true
    },
    [],
  )
  useEffect(() => {
    if (id !== 'game') stopListen.current = true
  }, [id])

  const again = () => {
    setPos(0)
    setResult(null)
    setMoving(false)
  }

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined
  let oops: ReactNode | undefined

  if (id === 'try') {
    pose = tryHeard && tryHeard !== 'quiet' ? 'oops' : 'curious'
    say = 'I want to walk when you say “go”. Try it!'
    task = mic.state !== 'on' ? 'Turn on your microphone' : 'Press the button and say “go”'
    ready = !!tryHeard && tryHeard !== 'quiet'
    if (tryHeard === 'quiet') oops = 'I didn’t hear anything. Speak a bit louder, close to the microphone.'
    win = 'I heard a sound, and here it is as numbers: a picture of loudness. But I don’t know which word it is. Nobody taught me.'
    winIcon = '🤷'
  } else if (id === 'record') {
    pose = 'building'
    say = 'Teach me. Record each word a few times. Say it a bit differently each time.'
    task = `Record “go” and “stop” ${NEED} times each (go ${count('go')} · stop ${count('stop')})`
    ready = count('go') >= NEED && count('stop') >= NEED && !recording
    if (tryHeard === 'quiet' && !ready) oops = 'That one was too quiet, so I left it out. Try again, a bit louder.'
    win = 'Look at the pictures: every “go” looks alike, and different from “stop”. That pattern in the numbers is what I learn.'
    winIcon = '🎨'
  } else if (id === 'game') {
    pose = result === 'won' ? 'proud' : result === 'missed' ? 'oops' : 'excited'
    say = !listening ? 'Game time! Say “go” to make me walk, and “stop” to stop me on the star.' : result === 'won' ? 'Right on the star! Your voice steered me.' : result === 'missed' ? 'Missed the star. Press Again and have another go.' : 'Listening…'
    task = !listening ? 'Press Start listening' : wins === 0 ? 'Stop Papi on the star' : undefined
    ready = wins >= 1
    win = `You steered me with only your voice. A minute ago, I didn’t know a single word.`
    winIcon = '⭐'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you built has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (id === 'game') stopListen.current = true
    if (!last) return next()
    onFinish([`Recorded ${recs.length} examples of your own voice`, `Steered Papi onto the star ${wins} time${wins === 1 ? '' : 's'}`, 'All the listening happened on your device'])
  }

  const micOn =
    mic.state !== 'on' ? (
      <div className="cam-off cam-off--mic">
        {mic.state === 'denied' ? (
          <p>The microphone is blocked. Allow it in your browser’s address bar, then try again.</p>
        ) : (
          <button className="btn btn--gold btn--xl" onClick={mic.start} disabled={mic.state === 'asking'}>
            🎙️ Turn on my microphone
          </button>
        )}
        <small>Your voice stays on this device. Nothing is uploaded.</small>
      </div>
    ) : (
      <div className="level" aria-label="How loud it is">
        <span aria-hidden>🎙️</span>
        <div className="meter meter--thin">
          <div className="meter-fill" style={{ width: `${level * 100}%` }} />
        </div>
      </div>
    )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} oops={oops} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id !== 'learned' && micOn}

      {id === 'try' && mic.state === 'on' && (
        <>
          <button className="btn btn--primary btn--xl" onClick={() => rec('try')} disabled={!!recording}>
            {recording ? '👂 Listening… say “go”' : '🎙️ Say “go”'}
          </button>
          {tryHeard && tryHeard !== 'quiet' && (
            <div className="heard">
              <SoundPic s={tryHeard} big />
              <p>
                <b>Heard:</b> a sound. <b>Word:</b> ❓ no idea
              </p>
            </div>
          )}
        </>
      )}

      {id === 'record' && mic.state === 'on' && (
        <div className="word-cols">
          {WORDS.map((w) => (
            <div key={w} className="word-col">
              <button className="btn btn--primary" onClick={() => rec(w)} disabled={!!recording}>
                {recording === w ? '👂 Say it now…' : `🎙️ Record “${w}”`}
              </button>
              <div className="word-recs">
                {recs
                  .filter((r) => r.word === w)
                  .map((r, i) => (
                    <SoundPic key={i} s={r.s} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {id === 'game' && mic.state === 'on' && (
        <>
          <div className="lx-track">
            <div className="lx-track-star" style={{ left: `${STAR[0]}%`, width: `${STAR[1] - STAR[0]}%` }}>
              ⭐
            </div>
            <div className="lx-track-papi" style={{ left: `${pos}%` }}>
              🐦
            </div>
          </div>
          {heard && (
            <p className="heard-word">
              Heard: <b>“{heard.word}”</b> · {Math.round(heard.sure * 100)}% of the closest examples agree
            </p>
          )}
          <div className="snap-row">
            {!listening ? (
              <button className="btn btn--gold btn--xl" onClick={listen}>
                👂 Start listening
              </button>
            ) : (
              <button className="btn btn--ghost" onClick={() => (stopListen.current = true)}>
                Stop listening
              </button>
            )}
            {result && (
              <button className="btn btn--primary" onClick={again}>
                ↺ Again
              </button>
            )}
          </div>
          <details className="reads">
            <summary>🔍 How I decide which word you said</summary>
            <pre>Your new word becomes a picture of numbers. I compare it with your {recs.length} recordings, find the 3 closest, and they vote.</pre>
          </details>
        </>
      )}

      {id === 'learned' && (
        <Learned term="Sound as numbers">
          A microphone measures loudness thousands of times a second. Turned into a picture of numbers, each word has its own pattern, and an AI can learn that pattern from a few examples. Voice assistants start the same way.
        </Learned>
      )}
    </LabShell>
  )
}

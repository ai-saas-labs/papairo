import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { mb, type Progress } from '../local'
import { chances, isEnd, loadTiny, nextScores, sample, showPiece, TINY_MB, type Context, type Option } from '../tinyllm'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'guess', chapter: 0 },
  { id: 'build', chapter: 1 },
  { id: 'dial', chapter: 1 },
  { id: 'ask', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const STARTERS = ['The cat sat on the', 'I brush my teeth every', 'Peanut butter and', 'Twinkle twinkle little']
const STORY = 'Once upon a time, a little robot'
const DIAL_START = 'My favourite food is'
const BUILD_GOAL = 8

const DIALS = [
  { id: 'safe', label: '🧊 Safe', t: 0.2 },
  { id: 'balanced', label: '🙂 Balanced', t: 0.8 },
  { id: 'wild', label: '🔥 Wild', t: 1.6 },
] as const
type DialId = (typeof DIALS)[number]['id']

const ASKS = ['Write a short poem about rain.', 'Give me three names for a pet robot.', 'Explain the moon to a five year old.']

type Scores = Awaited<ReturnType<typeof nextScores>>
/** One piece the AI wrote, with the other pieces it almost wrote at that moment. */
type Written = { piece: string; options: Option[]; rank: number }

const pct = (p: number) => (p >= 0.995 ? '99%' : p < 0.01 ? '<1%' : `${Math.round(p * 100)}%`)
const sameWord = (a: string, b: string) => a.trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === b.trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** The top choices as bars. Tappable when `onPick` is given. */
function Choices({ options, onPick, mark }: { options: Option[]; onPick?: (o: Option) => void; mark?: number }) {
  const top = options.slice(0, 5)
  const max = top[0]?.p || 1
  return (
    <div className="nw-choices">
      {top.map((o) => {
        const body = (
          <>
            <span className="nw-bar" style={{ width: `${Math.max(4, (o.p / max) * 100)}%` }} />
            <b>{showPiece(o.piece)}</b>
            <em>{pct(o.p)}</em>
          </>
        )
        return onPick ? (
          <button key={o.id} className="nw-choice" onClick={() => onPick(o)}>
            {body}
          </button>
        ) : (
          <div key={o.id} className={`nw-choice ${mark === o.id ? 'nw-choice--mark' : ''}`}>
            {body}
          </div>
        )
      })}
    </div>
  )
}

export function NextWordLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [model, setModel] = useState<'none' | 'loading' | 'ready' | 'error'>('none')
  const [dl, setDl] = useState<Progress>({ loaded: 0, total: 0 })
  const [busy, setBusy] = useState(false)

  // Before: guess the next word
  const [starter, setStarter] = useState(STARTERS[0])
  const [guess, setGuess] = useState('')
  const [reveal, setReveal] = useState<{ starter: string; guess: string; options: Option[] } | null>(null)
  const [guessed, setGuessed] = useState<{ hit: boolean }[]>([])

  // Build it: a story, one piece at a time
  const [story, setStory] = useState<{ piece: string; mine: boolean }[]>([])
  const [storyOpts, setStoryOpts] = useState<Option[]>([])

  // Build it: the creativity dial
  const [dial, setDial] = useState<DialId>('balanced')
  const [dialScores, setDialScores] = useState<Scores>([])
  const [drafts, setDrafts] = useState<{ dial: DialId; text: string }[]>([])
  const [live, setLive] = useState('')

  // After: ask the tiny AI
  const [ask, setAsk] = useState(ASKS[0])
  const [answer, setAnswer] = useState<{ q: string; pieces: Written[]; done: boolean } | null>(null)
  const [peek, setPeek] = useState<number | null>(null)
  const [peeked, setPeeked] = useState<number[]>([])
  const stop = useRef(false)

  useEffect(() => {
    stop.current = false
    return () => void (stop.current = true)
  }, [])

  const getModel = async () => {
    setModel('loading')
    try {
      await loadTiny(setDl)
      setModel('ready')
    } catch {
      setModel('error')
    }
  }

  const options = async (ctx: Context, written = '', t = 1) => chances(await nextScores(ctx, written), t)

  const doReveal = async () => {
    const g = guess.trim()
    if (!g) return
    setBusy(true)
    const opts = await options({ text: starter })
    setReveal({ starter, guess: g, options: opts })
    setGuessed((x) => [...x, { hit: opts.slice(0, 5).some((o) => sameWord(o.piece, g)) }])
    setBusy(false)
  }

  const storyText = STORY + story.map((s) => s.piece).join('')
  useEffect(() => {
    if (id !== 'build' || model !== 'ready') return
    let on = true
    nextScores({ text: storyText }).then((s) => on && setStoryOpts(chances(s, 1)))
    return () => void (on = false)
  }, [id, model, storyText])

  const addPiece = (o: Option, mine: boolean) => {
    setStoryOpts([])
    setStory((s) => [...s, { piece: o.piece, mine }])
  }

  useEffect(() => {
    if (id !== 'dial' || model !== 'ready' || dialScores.length) return
    nextScores({ text: DIAL_START }).then(setDialScores)
  }, [id, model, dialScores.length])

  /** Writes up to `max` pieces, picking each one at random by its chance. Shows them as they come. */
  const write = async (ctx: Context, t: number, max: number, onPiece: (w: Written) => void) => {
    let written = ''
    for (let i = 0; i < max && !stop.current; i++) {
      const opts = await options(ctx, written, t)
      const pick = sample(opts)
      if (isEnd(pick.piece)) break
      written += pick.piece
      onPiece({ piece: pick.piece, options: opts, rank: opts.findIndex((o) => o.id === pick.id) + 1 })
    }
    return written
  }

  const runDial = async () => {
    setBusy(true)
    setLive('')
    const t = DIALS.find((d) => d.id === dial)!.t
    let text = ''
    await write({ text: DIAL_START }, t, 14, (w) => {
      text += w.piece
      setLive(text)
    })
    setDrafts((d) => [{ dial, text }, ...d])
    setLive('')
    setBusy(false)
  }

  const runAsk = async () => {
    const q = ask.trim()
    if (!q) return
    setBusy(true)
    setPeek(null)
    const pieces: Written[] = []
    setAnswer({ q, pieces: [], done: false })
    await write({ text: q, chat: true }, 0.7, 45, (w) => {
      pieces.push(w)
      setAnswer({ q, pieces: [...pieces], done: false })
    })
    setAnswer({ q, pieces, done: true })
    setBusy(false)
  }

  const tapWord = (i: number) => {
    setPeek(peek === i ? null : i)
    setPeeked((p) => (p.includes(i) ? p : [...p, i]))
  }

  const hits = guessed.filter((g) => g.hit).length
  const added = story.length
  const triedSafe = drafts.some((d) => d.dial === 'safe')
  const triedWild = drafts.some((d) => d.dial === 'wild')
  const dialOpts = chances(dialScores, DIALS.find((d) => d.id === dial)!.t)

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'guess') {
    pose = reveal ? (guessed[guessed.length - 1]?.hit ? 'excited' : 'thinking') : 'curious'
    say = !reveal ? 'Here is a real AI, running on your device. First, a game: guess the next word, then see what the AI guesses.' : guessed[guessed.length - 1]?.hit ? 'You think like the AI! Your word was in its top 5.' : 'Different from the AI! It picks the words it saw most often after this, in the text it learned from.'
    task = model !== 'ready' ? 'Download the tiny AI' : !reveal ? 'Type your guess, then reveal the AI’s' : undefined
    ready = !!reveal
    win = 'That’s the one trick behind ChatGPT: it guesses the next word, again and again. Each guess is a chance, not a fact.'
    winIcon = '🎯'
  } else if (id === 'build') {
    pose = added >= BUILD_GOAL ? 'proud' : 'building'
    say = 'Now write a story together. The AI offers its top 5 next pieces. You choose. Watch the chances change after every piece.'
    task = added < BUILD_GOAL ? `Add ${BUILD_GOAL} pieces (${added} of ${BUILD_GOAL})` : undefined
    ready = added >= BUILD_GOAL
    win = 'You just did what an AI does when it writes: look at everything so far, guess the next piece, add it, repeat. These pieces are called tokens. You will meet them up close in Lab 4.'
    winIcon = '✍️'
  } else if (id === 'dial') {
    pose = triedSafe && triedWild ? 'excited' : 'thinking'
    say = 'Every chatbot has a creativity dial. Move it and watch the bars. Then let the AI write with it.'
    task = !(triedSafe && triedWild) ? `Write once on Safe ${triedSafe ? '✓' : ''} and once on Wild ${triedWild ? '✓' : ''}` : undefined
    ready = triedSafe && triedWild
    win = 'Safe almost always picks the top word, so it sounds the same every time. Wild gives unlikely words a chance, so it gets creative, then strange. This dial is called temperature.'
    winIcon = '🌡️'
  } else if (id === 'ask') {
    pose = answer?.done && peeked.length >= 2 ? 'proud' : 'curious'
    say = !answer ? 'Now the same tiny AI answers a request, like ChatGPT. Pick one or type your own.' : !answer.done ? 'Writing, one piece at a time…' : 'Tap any word to see what else the AI almost wrote there.'
    task = !answer?.done ? 'Ask the AI something' : peeked.length < 2 ? `Tap 2 words to peek inside (${peeked.length} of 2)` : undefined
    ready = !!answer?.done && peeked.length >= 2
    win = 'Poems, emails, code: all generative AI writes this way, one likely piece at a time. This one has 135 million numbers. The live AI in the Pro labs is far bigger, so its answers are far better.'
    winIcon = '✨'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you learned has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Guessed the next word ${guessed.length} time${guessed.length === 1 ? '' : 's'}, matching the AI ${hits} time${hits === 1 ? '' : 's'}`, `Wrote a story with a real AI, ${added} pieces long`, 'Turned the creativity dial from safe to wild', 'Peeked inside a generated answer, word by word'])
  }

  const gate = (
    <div className="gate">
      <p className="gate-what">
        📦 <strong>A real tiny language model (SmolLM2), about {TINY_MB} MB</strong>
      </p>
      <p>It learned from trillions of words. It runs on your device, so nothing you type leaves it. Best on Wi-Fi.</p>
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
          <p>The model could not download. A school or office network sometimes blocks huggingface.co.</p>
          <button className="btn btn--ghost" onClick={getModel}>
            Try again
          </button>
        </div>
      )}
    </div>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {model !== 'ready' && id !== 'learned' && gate}

      {model === 'ready' && id === 'guess' && (
        <>
          <div className="chat-suggest lx-chat-suggest">
            {STARTERS.map((s) => (
              <button
                key={s}
                className={`chip-q ${s === starter ? 'chip-q--on' : ''}`}
                onClick={() => {
                  setStarter(s)
                  setGuess('')
                }}
              >
                {s}…
              </button>
            ))}
          </div>
          <form
            className="nw-guess"
            onSubmit={(e) => {
              e.preventDefault()
              doReveal()
            }}
          >
            <p className="nw-sentence">
              {starter} <span className="nw-blank">{guess.trim() || '___'}</span>
            </p>
            <input className="lab-input" value={guess} onChange={(e) => setGuess(e.target.value.slice(0, 20))} placeholder="Your guess for the next word" aria-label="Your guess" />
            <button className="btn btn--gold btn--xl" disabled={!guess.trim() || busy}>
              {busy ? 'The AI is thinking…' : '🤖 Reveal the AI’s guess'}
            </button>
          </form>
          {reveal && (
            <div className="nw-reveal">
              <small>
                After “{reveal.starter}”, the AI’s top 5 · you said “{reveal.guess}”
              </small>
              <Choices options={reveal.options} mark={reveal.options.find((o) => sameWord(o.piece, reveal.guess))?.id} />
            </div>
          )}
        </>
      )}

      {model === 'ready' && id === 'build' && (
        <>
          <p className="nw-story">
            <span>{STORY}</span>
            {story.map((s, i) => (
              <span key={i} className={s.mine ? 'nw-mine' : 'nw-ai'}>
                {s.piece}
              </span>
            ))}
            <span className="nw-caret" aria-hidden />
          </p>
          {storyOpts.length ? (
            <>
              <small className="nw-hint">Tap the next piece. Longer bar = more likely.</small>
              <Choices options={storyOpts} onPick={(o) => addPiece(o, true)} />
              <button className="btn-link" onClick={() => addPiece(sample(storyOpts), false)}>
                🎲 Let the AI pick
              </button>
            </>
          ) : (
            <p className="lab-note">The AI is thinking…</p>
          )}
          {story.length > 0 && (
            <button className="btn-link btn-link--muted" onClick={() => setStory([])}>
              ↺ Start over
            </button>
          )}
        </>
      )}

      {model === 'ready' && id === 'dial' && (
        <>
          <div className="nw-dial">
            {DIALS.map((d) => (
              <button key={d.id} className={d.id === dial ? 'nw-dial--on' : ''} onClick={() => setDial(d.id)} disabled={busy}>
                {d.label}
              </button>
            ))}
          </div>
          <div className="nw-reveal">
            <small>After “{DIAL_START}”, the chances on {DIALS.find((d) => d.id === dial)!.label}</small>
            {dialOpts.length ? <Choices options={dialOpts} /> : <p className="lab-note">The AI is thinking…</p>}
          </div>
          <button className="btn btn--gold btn--xl" onClick={runDial} disabled={busy || !dialOpts.length}>
            {busy ? 'Writing…' : `✍️ Write with ${DIALS.find((d) => d.id === dial)!.label}`}
          </button>
          {(live || drafts.length > 0) && (
            <div className="nw-drafts">
              {live && (
                <p className="nw-draft">
                  <em>{DIALS.find((d) => d.id === dial)!.label}</em>
                  {DIAL_START}
                  <b>{live}</b>
                </p>
              )}
              {drafts.map((d, i) => (
                <p key={i} className="nw-draft">
                  <em>{DIALS.find((x) => x.id === d.dial)!.label}</em>
                  {DIAL_START}
                  <b>{d.text}</b>
                </p>
              ))}
            </div>
          )}
        </>
      )}

      {model === 'ready' && id === 'ask' && (
        <>
          <div className="chat-suggest lx-chat-suggest">
            {ASKS.map((q) => (
              <button key={q} className={`chip-q ${q === ask ? 'chip-q--on' : ''}`} onClick={() => setAsk(q)} disabled={busy}>
                {q}
              </button>
            ))}
          </div>
          <form
            className="rule-own"
            onSubmit={(e) => {
              e.preventDefault()
              runAsk()
            }}
          >
            <input className="lab-input" value={ask} onChange={(e) => setAsk(e.target.value.slice(0, 80))} aria-label="Ask the AI" />
            <button className="btn btn--gold" disabled={busy || !ask.trim()}>
              Ask
            </button>
          </form>
          {answer && (
            <div className="nw-answer">
              <small>🤖 Tiny AI{answer.done ? ' · dotted words were not its top choice' : ''}</small>
              <p>
                {answer.pieces.map((w, i) => (
                  <button key={i} className={`nw-word ${peek === i ? 'nw-word--on' : ''} ${w.rank > 1 ? 'nw-word--alt' : ''}`} onClick={() => answer.done && tapWord(i)} disabled={!answer.done}>
                    {w.piece}
                  </button>
                ))}
                {!answer.done && <span className="nw-caret" aria-hidden />}
              </p>
            </div>
          )}
          {answer?.done && peek !== null && answer.pieces[peek] && (
            <div className="nw-reveal">
              <small>
                It wrote “{showPiece(answer.pieces[peek].piece)}”, its choice number {answer.pieces[peek].rank}. It almost wrote:
              </small>
              <Choices options={answer.pieces[peek].options} mark={answer.pieces[peek].options[answer.pieces[peek].rank - 1]?.id} />
            </div>
          )}
        </>
      )}

      {id === 'learned' && (
        <>
          <Learned term="Large language model (LLM)">An AI that has read a huge amount of text and learned to guess the next piece. ChatGPT and Claude are LLMs, just much bigger than the one you used.</Learned>
          <Learned term="Next-token prediction">Writing one piece at a time: look at everything so far, give every possible next piece a chance, pick one, repeat.</Learned>
          <Learned term="Temperature">The creativity dial. Low picks the safest piece. High gives unlikely pieces a chance.</Learned>
          <Learned term="Generative AI">AI that makes new things, like text, pictures or music, instead of only sorting or labelling them.</Learned>
        </>
      )}
    </LabShell>
  )
}

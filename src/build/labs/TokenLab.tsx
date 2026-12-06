import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, NameIt, useSteps } from '../LabShell'
import { ModelGate } from '../ModelGate'
import { Range } from '../viz'
import { decode, distribution, loadLM, loadTokenizer, nextLogits, sampleFrom, tokenize, topK, type Piece } from '../local'
import type { LabProps } from './types'

const CHAPTERS = ['Chop text into tokens', 'Guess the next token', 'Turn up the heat']
const STEPS = [
  { id: 'get', chapter: 0 },
  { id: 'name', chapter: 0 },
  { id: 'guess', chapter: 0 },
  { id: 'hunt', chapter: 0 },
  { id: 'ids', chapter: 0 },
  { id: 'token', chapter: 0 },
  { id: 'brain', chapter: 1 },
  { id: 'first', chapter: 1 },
  { id: 'build', chapter: 1 },
  { id: 'loop', chapter: 1 },
  { id: 'heat', chapter: 2 },
  { id: 'write', chapter: 2 },
] as const

const LONG_WORD = 'unbelievably'
const HUNT = ['pizza', 'supercalifragilistic', 'Thiruvananthapuram', 'こんにちは', '🦢🙂']
const RHYME = 'Twinkle, twinkle, little'
const START = 'Once upon a time, a little robot named Papi'
const COLD = 0.2
const HOT = 1.6
const HUES = ['#e2dcff', '#fff1c2', '#dcf7ee', '#ffe3de', '#d9ecff']
type Bucket = 'one' | 'few' | 'many'
const bucketOf = (n: number): Bucket => (n <= 1 ? 'one' : n <= 3 ? 'few' : 'many')

/** A token as people can read it: a leading space is shown as a small gap marker. */
const show = (t: string) => (t === '' ? '∅' : t.replace(/\n/g, '⏎'))

export function TokenLab({ lab, onExit, onFinish }: LabProps) {
  const { id, step, at, of, next, last } = useSteps(lab.id, STEPS)

  // Chapter 1: the tokenizer
  const [tokReady, setTokReady] = useState(false)
  const [text, setText] = useState('')
  const [pieces, setPieces] = useState<Piece[]>([])
  const [name, setName] = useState<{ text: string; n: number } | null>(null)
  const [bucket, setBucket] = useState<Bucket | null>(null)
  const [best, setBest] = useState<{ text: string; n: number } | null>(null)
  const [flipped, setFlipped] = useState(false)

  // Chapters 2 and 3: the model
  const [lmReady, setLmReady] = useState(false)
  const [story, setStory] = useState(RHYME)
  const [logits, setLogits] = useState<Float32Array | null>(null)
  const [thinking, setThinking] = useState(false)
  const [labels, setLabels] = useState<Record<number, string>>({})
  const [firstPick, setFirstPick] = useState<number | null>(null)
  const [picked, setPicked] = useState(0)
  const [temp, setTemp] = useState(1)
  const [seen, setSeen] = useState({ cold: false, hot: false })
  const [runs, setRuns] = useState<{ cold?: string; hot?: string }>({})
  const [writing, setWriting] = useState<'cold' | 'hot' | null>(null)
  const [error, setError] = useState('')
  const storyRef = useRef(story)
  storyRef.current = story

  // The text each tokenizer step works on.
  const source = id === 'guess' ? LONG_WORD : id === 'ids' ? `${name?.text || 'Papi'} loves pizza` : text
  useEffect(() => {
    if (!tokReady || step.chapter !== 0) return
    let live = true
    const t = setTimeout(
      async () => {
        const p = source.trim() ? await tokenize(source.trim()) : []
        if (!live) return
        setPieces(p)
        const clean = source.trim()
        if (id === 'name' && clean) setName({ text: clean, n: p.length })
        if (id === 'hunt' && clean && !/\s/.test(clean)) setBest((b) => (!b || p.length > b.n ? { text: clean, n: p.length } : b))
      },
      id === 'name' || id === 'hunt' ? 200 : 0,
    )
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [source, tokReady, id, step.chapter])

  useEffect(() => {
    if (id === 'name' || id === 'hunt') {
      setText('')
      setPieces([])
    }
  }, [id])

  const think = async (s: string) => {
    setThinking(true)
    setError('')
    try {
      const l = await nextLogits(s)
      const top = topK(distribution(l, 1), 40)
      const names: Record<number, string> = {}
      await Promise.all(top.map(async (t) => (names[t] = await decode(t))))
      setLabels((old) => ({ ...old, ...names }))
      setLogits(l)
      return l
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return null
    } finally {
      setThinking(false)
    }
  }

  // Each model step starts from the right sentence.
  useEffect(() => {
    if (!lmReady) return
    if (id === 'first') think(RHYME)
    if (id === 'build') {
      setStory(START)
      setLogits(null)
      think(START)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lmReady, id])

  const T = id === 'heat' ? temp : 1
  const probs = logits ? distribution(logits, T) : null
  const top = probs ? topK(probs, 6) : []

  const append = async (tok: number) => {
    const piece = labels[tok] ?? (await decode(tok))
    const s = storyRef.current + piece
    setStory(s)
    await think(s)
  }

  const write = async (kind: 'cold' | 'hot') => {
    setWriting(kind)
    setError('')
    try {
      let s = START
      let out = ''
      for (let i = 0; i < 14; i++) {
        const l = await nextLogits(s)
        const piece = await decode(sampleFrom(distribution(l, kind === 'cold' ? COLD : HOT)))
        s += piece
        out += piece
        setRuns((r) => ({ ...r, [kind]: out }))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setWriting(null)
  }

  const finish = (early: boolean) =>
    onFinish(
      [
        name ? `Chopped “${name.text.slice(0, 24)}” into ${name.n} token${name.n === 1 ? '' : 's'} with a real tokenizer` : 'Chopped text into tokens with a real tokenizer',
        best ? `Found that “${best.text.slice(0, 24)}” breaks into ${best.n} tokens` : 'Saw rare words break into many tokens',
        early ? 'Saw the ID numbers an AI really reads' : `Picked ${picked} tokens yourself from a real model’s chances`,
        ...(early ? [] : ['Wrote the same story cold and hot, and saw the difference']),
      ].filter(Boolean),
    )

  // ---------- What Papi says, the one task, and when the step is done ----------
  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let ready = false
  let cta: string | undefined
  const real = pieces.length
  const topTok = logits ? topK(distribution(logits, 1), 1)[0] : null

  if (id === 'get') {
    ready = tokReady
    pose = ready ? 'happy' : 'curious'
    say = ready ? 'Got it! This is the exact chopper a real AI model uses.' : 'An AI cannot read letters or words. First it chops text into little pieces called tokens.'
    task = 'Get the real chopper'
    win = 'The tokenizer is on your device now. Nothing you type leaves it.'
  } else if (id === 'name') {
    ready = !!name && text.trim() !== '' && real > 0
    pose = ready ? 'happy' : 'curious'
    say = ready ? `To an AI, “${text.trim()}” is ${real} token${real === 1 ? '' : 's'}. Each colour is one piece.` : 'Let’s chop something you know well.'
    task = 'Type your name'
    win = real === 1 ? 'One whole token! Very common words and names get a piece of their own.' : 'Chopped! Less common names get cut into smaller pieces the AI already knows.'
  } else if (id === 'guess') {
    ready = bucket !== null && real > 0
    pose = ready ? (bucket === bucketOf(real) ? 'proud' : 'oops') : 'thinking'
    say = ready ? `${real} token${real === 1 ? '' : 's'}! The chopper cuts long words into chunks it has seen many times.` : `Here is a long word: “${LONG_WORD}”.`
    task = 'Predict: how many tokens will it become?'
    win = bucket === bucketOf(real) ? 'You called it. Tokens are often parts of words, not whole words.' : 'Surprise! Tokens are often parts of words, not whole words.'
  } else if (id === 'hunt') {
    ready = !!best && best.n >= 4
    pose = ready ? 'excited' : real === 1 ? 'happy' : 'investigating'
    say = ready ? `“${best!.text}” breaks into ${best!.n} tokens!` : real === 1 ? 'Just 1 token. That one is too common. Try something rarer.' : real > 1 ? `${real} tokens. Can you find something that breaks into more?` : 'Token hunt! Some words stay whole, others get chopped to bits.'
    task = 'Find one word that breaks into 4 or more tokens'
    win = 'Rare words, other languages and emoji cost more tokens. That is why AI limits are counted in tokens, not words.'
  } else if (id === 'ids') {
    ready = flipped
    pose = ready ? 'proud' : 'curious'
    say = ready ? 'This list of numbers is all the AI gets. It never sees a single letter.' : 'One more secret. Every token has its own ID number.'
    task = 'Tap to see what the AI really sees'
    win = 'Text in, numbers out. Everything a language model does starts from these IDs.'
  } else if (id === 'token') {
    pose = 'proud'
    say = 'Those little pieces are the first big idea of language models.'
    ready = true
  } else if (id === 'brain') {
    ready = lmReady
    pose = ready ? 'excited' : 'thinking'
    say = ready ? 'The model is in your browser. You can even switch off your Wi-Fi now.' : 'Now the brain: a real language model, small enough to run on your device.'
    task = 'Download the model (Wi-Fi is best)'
    win = '135 million weights, ready to go. Tiny next to ChatGPT, but it works the same way.'
  } else if (id === 'first') {
    ready = firstPick !== null && !!logits
    pose = ready ? (firstPick === topTok ? 'proud' : 'happy') : thinking ? 'thinking' : 'curious'
    say = ready ? `My top pick was “${show(labels[topTok!] ?? '').trim()}”. But look: every token gets some chance.` : 'A language model does one job: guess the next token. You try first.'
    task = thinking || !logits ? 'One moment, the model is reading…' : 'Which token will the model think is most likely?'
    win = firstPick === topTok ? 'You and the model agree. It learned this from reading huge amounts of text.' : 'The model does not “know” the answer. It gives every token a chance, learned from huge amounts of text.'
  } else if (id === 'build') {
    ready = picked >= 5 && !thinking
    pose = ready ? 'proud' : thinking ? 'thinking' : 'learning'
    say = ready ? 'We wrote that together: I gave the chances, you picked.' : picked === 0 ? 'Now you pick. I read the story so far and score the next token.' : 'I read the whole story again, and here are my new chances.'
    task = `Tap a token to add it to the story (${picked} of 5)`
    win = 'Read, score, pick one token, repeat. A chatbot writing an essay is this loop, running fast.'
  } else if (id === 'loop') {
    pose = 'proud'
    say = 'That loop is how every chatbot writes.'
    ready = true
  } else if (id === 'heat') {
    ready = seen.cold && seen.hot
    pose = temp <= 0.4 ? 'thinking' : temp >= HOT ? 'excited' : 'curious'
    say = temp <= 0.4 ? 'Cold: my top token takes almost all the chance. Safe and predictable.' : temp >= HOT ? 'Hot: the chances even out, so odd tokens can win too.' : 'When I pick by chance, one knob changes how bold I am: temperature.'
    task = !seen.cold ? 'Drag all the way to 🧊' : 'Now drag all the way to 🔥'
    win = 'Temperature does not change what the model knows. It only reshapes the chances before it picks.'
  } else if (id === 'write') {
    ready = !!runs.cold && !!runs.hot && !writing
    pose = writing ? 'learning' : ready ? 'happy' : 'curious'
    say = writing ? 'Rolling the dice, one token at a time…' : ready ? 'Same model, same first words. Only the temperature changed.' : 'Let me finish the same story twice: once cold, once hot.'
    task = !runs.cold ? 'Tap “Write it cold”' : 'Now tap “Write it hot”'
    win = 'Cold is steady, hot is surprising. Every AI chat app sets this knob for you.'
    cta = 'Finish the build ✨'
  }

  const tokens = (
    <div className={`tok-out ${flipped && id === 'ids' ? 'tok-out--ids' : ''}`} aria-live="polite">
      {pieces.length === 0 && <span className="tok-empty">Tokens appear here</span>}
      {pieces.map((p, i) => (
        <span key={`${i}-${p.id}`} className="tok" style={{ background: HUES[i % HUES.length], animationDelay: `${Math.min(i, 12) * 0.05}s` }}>
          <span className="tok-text">{id === 'ids' && flipped ? p.id : show(p.text)}</span>
        </span>
      ))}
    </div>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} ready={ready} cta={cta} onNext={() => (last ? finish(false) : next())} onExit={onExit}>
      {id === 'get' && (
        <>
          <div className="chop-demo" aria-hidden>
            <span>un</span>
            <span>believ</span>
            <span>ably</span>
          </div>
          <ModelGate what="A real tokenizer, with a vocabulary of 49,152 tokens" size="about 2 MB" load={() => loadTokenizer()} ready={tokReady} onReady={() => setTokReady(true)} />
        </>
      )}

      {(id === 'name' || id === 'hunt') && (
        <>
          <input className="lab-input lab-input--big" value={text} onChange={(e) => setText(e.target.value)} placeholder={id === 'name' ? 'Your name' : 'Type a word…'} maxLength={40} autoFocus aria-label={id === 'name' ? 'Your name' : 'A word to chop'} />
          {id === 'hunt' && (
            <div className="chips">
              {HUNT.map((t) => (
                <button key={t} className="chip chip--sm" onClick={() => setText(t)}>
                  {t}
                </button>
              ))}
            </div>
          )}
          {tokens}
          {real > 0 && (
            <p className="tok-count">
              <strong>{real}</strong> token{real === 1 ? '' : 's'}
            </p>
          )}
        </>
      )}

      {id === 'guess' && (
        <>
          {bucket === null ? (
            <div className="tok-out">
              <span className="tok tok--whole">
                <span className="tok-text">{LONG_WORD}</span>
              </span>
            </div>
          ) : (
            tokens
          )}
          <div className="options options--row3">
            {(
              [
                ['one', 'Just 1'],
                ['few', '2 or 3'],
                ['many', '4 or more'],
              ] as const
            ).map(([b, label]) => (
              <button key={b} className={`option ${bucket && real && bucketOf(real) === b ? 'right' : bucket === b ? 'chosen' : bucket ? 'dim' : ''}`} disabled={bucket !== null} onClick={() => setBucket(b)}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}

      {id === 'ids' && (
        <>
          {tokens}
          {!flipped && (
            <button className="btn btn--gold btn--xl" onClick={() => setFlipped(true)}>
              👓 Show what the AI sees
            </button>
          )}
          {flipped && (
            <button className="btn-link btn-link--muted" onClick={() => setFlipped(false)}>
              Flip back to text
            </button>
          )}
        </>
      )}

      {id === 'token' && (
        <NameIt emoji="🧩" term="Token" did={name ? `Your name was ${name.n} of them.` : undefined}>
          A small piece of text: a word, part of a word, or a symbol. Models read, write and are billed in tokens.
        </NameIt>
      )}

      {id === 'brain' && (
        <>
          <ModelGate what="SmolLM2, a real language model with 135 million weights" size="about 120 MB" load={(on) => loadLM(on)} ready={lmReady} onReady={() => setLmReady(true)}>
            <p className="gate-note">It downloads once, then runs fully on your device.</p>
          </ModelGate>
          {!lmReady && (
            <button className="btn-link btn-link--muted" onClick={() => finish(true)}>
              Not on Wi-Fi? Finish the lab here
            </button>
          )}
        </>
      )}

      {(id === 'first' || id === 'build' || id === 'heat') && (
        <>
          <div className="story" aria-live="polite">
            {id === 'first' ? RHYME : story}
            {id === 'first' && firstPick !== null && topTok !== null ? (
              <span className="story-blank story-blank--filled">{show(labels[topTok] ?? '').trim()}</span>
            ) : (
              <span className="story-blank">{thinking ? '●●●' : '   ?   '}</span>
            )}
          </div>
          {error && <p className="lab-error">The model hit a problem: {error}</p>}

          {id === 'first' && logits && firstPick === null && (
            <div className="options">
              {[...topK(distribution(logits, 1), 4)]
                .sort((a, b) => a - b)
                .map((t) => (
                  <button key={t} className="option" onClick={() => setFirstPick(t)}>
                    “{show(labels[t] ?? '…').trim()}”
                  </button>
                ))}
            </div>
          )}

          {id === 'heat' && (
            <div className="heat">
              <span aria-hidden>🧊</span>
              <Range
                min={COLD}
                max={HOT}
                step={0.1}
                value={temp}
                aria-label="Temperature"
                onChange={(e) => {
                  const v = +e.target.value
                  setTemp(v)
                  setSeen((s) => ({ cold: s.cold || v <= COLD + 0.01, hot: s.hot || (s.cold && v >= HOT - 0.01) }))
                }}
              />
              <span aria-hidden>🔥</span>
              <strong>{temp.toFixed(1)}</strong>
            </div>
          )}

          {probs && (id !== 'first' || firstPick !== null) && (
            <div className="next-tokens">
              <p className="guess-title">{id === 'build' ? 'The model’s chances for the next token' : id === 'heat' ? 'Same scores, reshaped by temperature' : 'What the model really thinks'}</p>
              <div className="pick-list">
                {top.map((t) => {
                  const Row = id === 'build' ? 'button' : 'div'
                  return (
                    <Row
                      key={t}
                      className={`pick ${id === 'first' && t === topTok ? 'pick--top' : ''} ${id === 'first' && t === firstPick ? 'pick--mine' : ''}`}
                      {...(id === 'build'
                        ? {
                            disabled: thinking || picked >= 5,
                            onClick: async () => {
                              setPicked((p) => p + 1)
                              await append(t)
                            },
                          }
                        : {})}
                    >
                      <span className="tok-text">{show(labels[t] ?? '…')}</span>
                      <span className="pbar-track">
                        <span className="pbar-fill" style={{ width: `${Math.max(1, probs[t] * 100)}%` }} />
                      </span>
                      <span className="pbar-p">{probs[t] >= 0.995 ? '100%' : `${(probs[t] * 100).toFixed(probs[t] < 0.1 ? 1 : 0)}%`}</span>
                    </Row>
                  )
                })}
              </div>
              {id === 'first' && <p className="lab-note">These are the top 6 of 49,152 tokens. Every one of them got a score.</p>}
            </div>
          )}
        </>
      )}

      {id === 'loop' && (
        <NameIt emoji="🔁" term="Next-token prediction" did={`You ran the loop ${picked} times by hand.`}>
          Read everything so far, give every possible token a chance, pick one, add it, repeat. That is all a language model does.
        </NameIt>
      )}

      {id === 'write' && (
        <>
          <p className="story story--start">{START}…</p>
          {error && <p className="lab-error">The model hit a problem: {error}</p>}
          <div className="twin">
            {(['cold', 'hot'] as const).map((k) => (
              <div key={k} className={`twin-card twin-card--${k}`}>
                <strong>{k === 'cold' ? `🧊 Cold · ${COLD}` : `🔥 Hot · ${HOT}`}</strong>
                {runs[k] ? (
                  <p>
                    …{runs[k]}
                    {writing === k && <span className="dots"> ●●●</span>}
                  </p>
                ) : (
                  <button className="btn btn--gold" disabled={writing !== null || (k === 'hot' && !runs.cold)} onClick={() => write(k)}>
                    ✍️ Write it {k}
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </LabShell>
  )
}

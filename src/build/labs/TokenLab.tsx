import { useEffect, useRef, useState } from 'react'
import { LabFrame, UnderTheHood, type Coach } from '../LabFrame'
import { ModelGate } from '../ModelGate'
import { Bars, Range } from '../viz'
import { decode, distribution, loadLM, loadTokenizer, nextLogits, sampleFrom, tokenize, topK, type Piece } from '../local'
import type { LabProps } from './types'

const STAGES = ['Break text into tokens', 'Be the model', 'Turn up the temperature']
const TRY = ['unbelievably', 'Hyderabad', 'こんにちは', '12345 + 67890', 'ChatGPT', '🙂🦢']
const START = 'Once upon a time, a little paper robot named Papi'
const HUES = ['#e2dcff', '#fff1c2', '#dcf7ee', '#ffe3de', '#d9ecff']

/** Shows a token's text with its spaces visible. */
const show = (t: string) => (t === '' ? '∅' : t.replace(/ /g, '·').replace(/\n/g, '⏎'))

export function TokenLab({ lab, onExit, onFinish }: LabProps) {
  const [stage, setStage] = useState(0)

  // Stage 1: tokenizer
  const [tokReady, setTokReady] = useState(false)
  const [text, setText] = useState('Papi loves unbelievably crunchy origami 🦢')
  const [pieces, setPieces] = useState<Piece[]>([])
  const [tried, setTried] = useState<string[]>([])

  // Stage 2 and 3: the model
  const [lmReady, setLmReady] = useState(false)
  const [story, setStory] = useState(START)
  const [logits, setLogits] = useState<Float32Array | null>(null)
  const [thinking, setThinking] = useState(false)
  const [picked, setPicked] = useState(0)
  const [labels, setLabels] = useState<Record<number, string>>({})
  const [temp, setTemp] = useState(1)
  const [rolled, setRolled] = useState<number | null>(null)
  const [runs, setRuns] = useState<{ t: number; text: string }[]>([])
  const [writing, setWriting] = useState(false)
  const [error, setError] = useState('')
  const storyRef = useRef(story)
  storyRef.current = story

  // Tokenize as you type.
  useEffect(() => {
    if (!tokReady || stage !== 0) return
    let live = true
    const t = setTimeout(async () => {
      const p = await tokenize(text)
      if (!live) return
      setPieces(p)
      const key = text.trim()
      if (key) setTried((tr) => (tr.includes(key) ? tr : [...tr, key]))
    }, 250)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [text, tokReady, stage])

  const think = async (s: string) => {
    setThinking(true)
    setError('')
    try {
      const l = await nextLogits(s)
      const top = topK(distribution(l, 1), 40)
      const names: Record<number, string> = {}
      await Promise.all(top.map(async (id) => (names[id] = await decode(id))))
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

  useEffect(() => {
    if (lmReady && stage >= 1 && !logits) think(story)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lmReady, stage])

  const T = stage === 2 ? temp : 1
  const probs = logits ? distribution(logits, T) : null
  const top = probs ? topK(probs, 8) : []

  const append = async (id: number) => {
    const piece = labels[id] ?? (await decode(id))
    const s = storyRef.current + piece
    setStory(s)
    setRolled(null)
    await think(s)
    return s
  }

  const write = async (n: number) => {
    setWriting(true)
    let s = storyRef.current
    const startLen = s.length
    for (let i = 0; i < n; i++) {
      const l = await nextLogits(s)
      const id = sampleFrom(distribution(l, temp))
      s += await decode(id)
      setStory(s)
    }
    await think(s)
    setRuns((r) => [...r, { t: temp, text: s.slice(startLen) }])
    setWriting(false)
  }

  // ---------- Coaching ----------
  const coach: Coach = (() => {
    if (stage === 0) {
      if (!tokReady) return { pose: 'curious', text: 'Before a language model reads anything, a tokenizer chops the text into pieces called tokens. Let’s get a real one, the exact tokenizer a real model uses.' }
      if (tried.length < 2) return { pose: 'investigating', text: `${pieces.length} tokens from ${[...text].length} characters. Common words are one token; rare words get chopped. Try the chips below or type your own.` }
      if (tried.length < 3) return { pose: 'learning', text: 'See how other languages and emoji need more tokens? Each colour is one piece. Try one more.' }
      return { pose: 'happy', text: 'You can see tokens now. The number under each one is its ID: the model only ever sees those numbers.' }
    }
    if (stage === 1) {
      if (!lmReady) return { pose: 'thinking', text: 'Now the real model: SmolLM2, 135 million parameters. Small next to ChatGPT, but it works the same way. It runs right inside your browser.' }
      if (picked === 0) return { pose: 'curious', text: 'These are the model’s real chances for the next token. YOU pick which one goes next. Tap one!' }
      if (picked < 5) return { pose: 'learning', text: `${picked} token${picked === 1 ? '' : 's'} added. Each tap, the model reads the whole story again and scores every one of its 49,152 tokens.` }
      return { pose: 'proud', text: 'You just did what a chatbot does, one token at a time. An LLM is this loop, run very fast.' }
    }
    const calm = runs.some((r) => r.t <= 0.3)
    const wild = runs.some((r) => r.t >= 1.3)
    if (!calm && !wild) return { pose: 'curious', text: 'Temperature reshapes the same chances. Slide it and watch the bars. Low = always the safe pick. High = surprises. Then let me write.' }
    if (!calm) return { pose: 'thinking', text: 'Now slide it way down, under 0.3, and let me write again.' }
    if (!wild) return { pose: 'thinking', text: 'Now crank it up past 1.3 and let me write. Brace yourself.' }
    return { pose: 'happy', text: 'Same model, same story, different temperature: focused vs. wild. That is the creativity knob in every AI chat app.' }
  })()

  const ready = stage === 0 ? tried.length >= 3 : stage === 1 ? picked >= 5 && !thinking : runs.some((r) => r.t <= 0.3) && runs.some((r) => r.t >= 1.3) && !writing
  const goal =
    stage === 0
      ? tokReady
        ? `Tokenize 3 different texts (${Math.min(tried.length, 3)}/3)`
        : 'Load the tokenizer'
      : stage === 1
        ? lmReady
          ? `Pick the next token 5 times (${picked}/5)`
          : 'Download the model'
        : 'Let Papi write once below 0.3 and once above 1.3'

  const next = () => {
    if (stage < STAGES.length - 1) return setStage(stage + 1)
    onFinish([
      `Tokenized ${tried.length} texts with a real tokenizer`,
      `Chose ${picked} tokens yourself from a real model's predictions`,
      `Generated text at ${runs.length} temperatures`,
      'Ran a 135M-parameter language model on your own device',
    ])
  }

  return (
    <LabFrame lab={lab} stages={STAGES} stage={stage} coach={coach} goal={goal} ready={ready} onNext={next} onExit={onExit}>
      {stage === 0 && (
        <>
          <ModelGate what="SmolLM2’s tokenizer: its real vocabulary of 49,152 tokens" size="about 2 MB" load={() => loadTokenizer()} ready={tokReady} onReady={() => setTokReady(true)} />
          {tokReady && (
            <>
              <textarea className="lab-input" rows={2} value={text} onChange={(e) => setText(e.target.value)} aria-label="Text to tokenize" />
              <div className="chips">
                {TRY.map((t) => (
                  <button key={t} className="chip chip--sm" onClick={() => setText(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <div className="tok-out" aria-live="polite">
                {pieces.map((p, i) => (
                  <span key={i} className="tok" style={{ background: HUES[i % HUES.length] }}>
                    <span className="tok-text">{show(p.text)}</span>
                    <small>{p.id}</small>
                  </span>
                ))}
              </div>
              <p className="tok-count">
                <strong>{[...text].length}</strong> characters → <strong>{pieces.length}</strong> tokens
              </p>
              <UnderTheHood title="How does a tokenizer decide?">
                <p>
                  It learned a list of 49,152 common chunks from a huge pile of text (byte-pair encoding). It starts from single bytes and greedily merges the
                  most common pairs. “·” marks a space: spaces belong to the token after them. A “�” is half of a character, like part of an emoji: some
                  characters need several byte-sized tokens.
                </p>
              </UnderTheHood>
            </>
          )}
        </>
      )}

      {stage >= 1 && (
        <>
          <ModelGate
            what="SmolLM2-135M, a real small language model"
            size="about 120 MB"
            load={(on) => loadLM(on)}
            ready={lmReady}
            onReady={() => setLmReady(true)}
          />
          {lmReady && (
            <>
              <div className="story" aria-live="polite">
                {story}
                {(thinking || writing) && <span className="dots"> ●●●</span>}
              </div>
              {error && <p className="lab-error">The model hit a problem: {error}</p>}
              {stage === 2 && (
                <label className="knob">
                  <span>
                    🌡️ Temperature <strong>{temp.toFixed(1)}</strong>
                  </span>
                  <Range min={0.1} max={2} step={0.1} value={temp} onChange={(e) => setTemp(+e.target.value)} disabled={writing} />
                </label>
              )}
              {probs && (
                <div className="next-tokens">
                  <p className="guess-title">
                    {stage === 1 ? 'Tap the token that goes next' : `Chances at temperature ${T.toFixed(1)}`}
                  </p>
                  {stage === 1 ? (
                    <div className="pick-list">
                      {top.map((id) => (
                        <button
                          key={id}
                          className="pick"
                          disabled={thinking}
                          onClick={async () => {
                            await append(id)
                            setPicked((p) => p + 1)
                          }}
                        >
                          <span className="tok-text">{show(labels[id] ?? '…')}</span>
                          <span className="pbar-track">
                            <span className="pbar-fill" style={{ width: `${Math.max(1, probs[id] * 100)}%` }} />
                          </span>
                          <span className="pbar-p">{(probs[id] * 100).toFixed(1)}%</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Bars items={top.map((id) => ({ key: id, label: show(labels[id] ?? '…'), p: probs[id] }))} highlight={rolled !== null ? top.indexOf(rolled) : undefined} />
                  )}
                </div>
              )}
              {stage === 1 && (
                <button className="btn-link btn-link--muted" disabled={thinking} onClick={() => (setStory(START), think(START))}>
                  Start the story again
                </button>
              )}
              {stage === 2 && (
                <>
                  <div className="label-row">
                    <button
                      className="btn btn--ghost"
                      disabled={writing || thinking || !probs}
                      onClick={async () => {
                        const id = sampleFrom(probs!)
                        setRolled(id)
                        setTimeout(() => append(id), 700)
                      }}
                    >
                      🎲 Roll one token
                    </button>
                    <button className="btn btn--gold" disabled={writing || thinking} onClick={() => write(15)}>
                      ✍️ Write 15 tokens
                    </button>
                  </div>
                  <button className="btn-link btn-link--muted" disabled={writing || thinking} onClick={() => (setStory(START), think(START))}>
                    Start the story again
                  </button>
                  {runs.length > 0 && (
                    <ul className="runs">
                      {runs.map((r, i) => (
                        <li key={i} className={r.t <= 0.3 ? 'run--calm' : r.t >= 1.3 ? 'run--wild' : ''}>
                          <small>🌡️ {r.t.toFixed(1)}</small>
                          {r.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  <UnderTheHood title="What does temperature do to the numbers?">
                    <p>
                      The model outputs a score (logit) for each of its 49,152 tokens. Each score is divided by the temperature, then softmax turns the scores
                      into chances. Below 1 the gaps grow, so the top token wins almost always. Above 1 the gaps shrink, so unlikely tokens get a real shot.
                    </p>
                  </UnderTheHood>
                </>
              )}
              {stage === 1 && (
                <UnderTheHood title="Is this really a model, or a script?">
                  <p>
                    Real. Your story goes through the tokenizer, into 30 layers of the network, and out come 49,152 scores. The bars are the top 8 after
                    softmax. You can turn off your Wi-Fi now and it keeps working: it all runs in your browser with ONNX Runtime.
                  </p>
                </UnderTheHood>
              )}
            </>
          )}
        </>
      )}
    </LabFrame>
  )
}

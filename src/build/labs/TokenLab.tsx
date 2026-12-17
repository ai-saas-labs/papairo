import { useEffect, useState, type ReactNode } from 'react'
import type { Tiktoken } from 'js-tiktoken/lite'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { count, loadTokenizer, pieces } from '../tokens'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'type', chapter: 0 },
  { id: 'hunt', chapter: 1 },
  { id: 'lang', chapter: 1 },
  { id: 'cost', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const LANGS = [
  { id: 'en', flag: '🇬🇧', label: 'English', text: 'Hello! How are you today? I hope you have a lovely day.' },
  { id: 'es', flag: '🇪🇸', label: 'Spanish', text: '¡Hola! ¿Cómo estás hoy? Espero que tengas un día precioso.' },
  { id: 'hi', flag: '🇮🇳', label: 'Hindi', text: 'नमस्ते! आज आप कैसे हैं? मुझे आशा है कि आपका दिन बहुत अच्छा हो।' },
  { id: 'te', flag: '🇮🇳', label: 'Telugu', text: 'హలో! ఈ రోజు మీరు ఎలా ఉన్నారు? మీ రోజు అద్భుతంగా ఉండాలని ఆశిస్తున్నాను.' },
]

const WORDY = `Hello there! I was wondering if you could possibly help me out with something, if it is not too much trouble at all. Could you please, if you have the time, write me a short and friendly birthday message for my good friend Maya, who is turning ten years old this coming Saturday? Thank you so very much in advance for all of your help with this!`

/** Price for one million tokens sent to the model, in US dollars (input price, December 2026). */
const MODELS = [
  { id: 'small', label: 'Small model (Claude Haiku)', price: 0.1 },
  { id: 'big', label: 'Big model (Claude Opus)', price: 4 },
]

const PEOPLE = [1_000, 10_000, 100_000, 1_000_000]

const money = (x: number) => (x >= 100 ? `$${Math.round(x).toLocaleString()}` : x >= 1 ? `$${x.toFixed(2)}` : x >= 0.01 ? `${Math.round(x * 100)}¢` : `${(x * 100).toFixed(2)}¢`)
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length

function Pieces({ enc, text, big }: { enc: Tiktoken; text: string; big?: boolean }) {
  const ps = pieces(enc, text)
  return (
    <p className={`toks ${big ? 'toks--big' : ''}`}>
      {ps.map((p, i) => (
        <span key={i} className={`tok tok--${i % 5}`} title={p.n > 1 ? `${p.n} tokens` : '1 token'}>
          {p.text.replace(/ /g, '\u00a0')}
          {p.n > 1 && <sup>{p.n}</sup>}
        </span>
      ))}
    </p>
  )
}

export function TokenLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [enc, setEnc] = useState<Tiktoken | null>(null)
  const [failed, setFailed] = useState(false)
  const [text, setText] = useState('')
  const [hunt, setHunt] = useState('')
  const [found, setFound] = useState<{ split?: string; whole?: string; ten?: string }>({})
  const [hint, setHint] = useState<string | null>(null)
  const [bet, setBet] = useState<string | null>(null)
  const [prompt, setPrompt] = useState(WORDY)
  const [people, setPeople] = useState(2)
  const [modelId, setModelId] = useState('small')

  useEffect(() => {
    loadTokenizer().then(setEnc, () => setFailed(true))
  }, [])

  // The token hunt: three things to find, checked live as you type.
  useEffect(() => {
    if (!enc || !hunt.trim()) return
    const t = hunt.trim()
    const n = count(enc, t)
    const oneWord = !/\s/.test(t)
    setFound((f) => ({
      split: f.split ?? (oneWord && /^[\p{L}']+$/u.test(t) && n >= 3 ? t : undefined),
      whole: f.whole ?? (oneWord && /^[\p{L}]+$/u.test(t) && t.length >= 9 && n === 1 ? t : undefined),
      ten: f.ten ?? (n === 10 ? t : undefined),
    }))
  }, [hunt, enc])

  const n = enc ? count(enc, text) : 0
  const langN = enc ? LANGS.map((l) => count(enc, l.text)) : []
  const most = langN.length ? LANGS[langN.indexOf(Math.max(...langN))] : null
  const wordyN = enc ? count(enc, WORDY) : 0
  const promptN = enc ? count(enc, prompt) : 0
  const model = MODELS.find((m) => m.id === modelId)!
  const perDay = (tokens: number) => (tokens * PEOPLE[people] * model.price) / 1_000_000
  const shrunk = promptN > 0 && promptN <= wordyN / 2 && words(prompt) >= 5

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'type') {
    pose = 'curious'
    say = 'You think the AI reads your words. It doesn’t! Type a message and see what it really reads.'
    task = 'Type a message (6 words or more)'
    ready = words(text) >= 6
    win = `${words(text)} words became ${n} tokens. The AI reads tokens: small pieces of text, each one a number.`
    winIcon = '🧩'
  } else if (id === 'hunt') {
    const got = Object.values(found).filter(Boolean).length
    pose = got === 3 ? 'proud' : 'investigating'
    say = 'Token hunt! Find all three. Type anything in the box, and watch the pieces.'
    task = `Find all 3 (${got} of 3)`
    ready = got === 3
    win = 'Common words are one token. Rare or long words get chopped into pieces. The AI learned the pieces that show up most.'
    winIcon = '🏆'
  } else if (id === 'lang') {
    pose = bet ? 'thinking' : 'curious'
    say = 'Here is the same message in four languages. Which one costs the most tokens?'
    task = !bet ? 'Make your guess' : undefined
    ready = !!bet
    win = most && langN[0] ? `${most.label} needs ${langN[LANGS.indexOf(most)]} tokens, ${(langN[LANGS.indexOf(most)] / langN[0]).toFixed(1)} times English. The AI read mostly English, so English got the big pieces. ${bet === most.id ? 'You called it!' : ''}` : ''
    winIcon = bet === most?.id ? '🎯' : '😮'
  } else if (id === 'cost') {
    pose = shrunk ? 'proud' : 'building'
    say = shrunk ? `Half the tokens, same request. At a million people a day that saves ${money(((wordyN - promptN) * 1_000_000 * model.price) / 1_000_000)} every day.` : 'AI companies charge per token. This app sends this message every time someone uses it. Make it cheaper: same meaning, fewer tokens.'
    task = !shrunk ? `Shrink it to ${Math.floor(wordyN / 2)} tokens or less (now ${promptN})` : undefined
    ready = shrunk
    win = 'Every token costs money and time. Short, clear prompts are cheaper, faster, and often work better.'
    winIcon = '💰'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you learned has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Your first message: ${words(text)} words, ${n} tokens`, `Found the token hunt words: “${found.split}” and “${found.whole}”`, `Shrank a prompt from ${wordyN} to ${promptN} tokens`])
  }

  if (!enc)
    return (
      <LabShell lab={lab} chapters={CHAPTERS} chapter={0} at={1} of={1} stepKey="load" pose="thinking" say={failed ? 'The tokenizer could not load. Check your connection and try again.' : 'Loading a real tokenizer…'} ready={false} onNext={() => {}} onExit={onExit}>
        {failed ? (
          <button className="btn btn--gold btn--xl" onClick={() => location.reload()}>
            Try again
          </button>
        ) : (
          <p className="lab-note">About 2 MB, once.</p>
        )}
      </LabShell>
    )

  const hunts = [
    { key: 'split' as const, emoji: '✂️', title: 'One word, 3+ tokens', hint: 'Try a long or rare word, like “unbelievably”, or a silly made-up one.' },
    { key: 'whole' as const, emoji: '🧱', title: 'A long word that is just 1 token', hint: 'Try a common long word, like “information” or “international”.' },
    { key: 'ten' as const, emoji: '🔟', title: 'Exactly 10 tokens', hint: 'Write a short sentence, then add or remove words until it says 10.' },
  ]

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'type' && (
        <>
          <textarea className="lab-input tok-input" rows={2} value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} placeholder="Type anything… try your name, or a long word" aria-label="Your message" autoFocus />
          <div className="tok-pipe">
            <div className="tok-stage">
              <small>✍️ You wrote</small>
              <p>{text || '…'}</p>
              <b>{words(text)} words</b>
            </div>
            <span className="tok-arrow" aria-hidden>
              ↓
            </span>
            <div className="tok-stage tok-stage--ai">
              <small>🤖 The AI reads</small>
              {text ? <Pieces enc={enc} text={text} big /> : <p>…</p>}
              <b>{n} tokens</b>
            </div>
            {text && (
              <details className="reads">
                <summary>🔢 …and each token is really a number</summary>
                <pre>{enc.encode(text).join('  ')}</pre>
              </details>
            )}
          </div>
        </>
      )}

      {id === 'hunt' && (
        <>
          <div className="hunt-cards">
            {hunts.map((h) => (
              <div key={h.key} className={`hunt ${found[h.key] ? 'hunt--done' : ''}`}>
                <span className="hunt-emoji">{found[h.key] ? '⭐' : h.emoji}</span>
                <div>
                  <strong>{h.title}</strong>
                  {found[h.key] ? (
                    <small>“{found[h.key]}” ✓</small>
                  ) : hint === h.key ? (
                    <small>{h.hint}</small>
                  ) : (
                    <button className="btn-link btn-link--muted" onClick={() => setHint(h.key)}>
                      Need a hint?
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <input className="lab-input" value={hunt} onChange={(e) => setHunt(e.target.value.slice(0, 120))} placeholder="Type here…" aria-label="Token hunt" />
          {hunt.trim() && (
            <div className="tok-stage tok-stage--ai">
              <Pieces enc={enc} text={hunt.trim()} big />
              <b>{count(enc, hunt.trim())} tokens</b>
            </div>
          )}
        </>
      )}

      {id === 'lang' && (
        <>
          <div className="langs">
            {LANGS.map((l, i) => (
              <button key={l.id} className={`lang ${bet === l.id ? 'lang--bet' : ''} ${bet ? 'lang--open' : ''}`} disabled={!!bet} onClick={() => setBet(l.id)}>
                <span className="lang-head">
                  {l.flag} <b>{l.label}</b>
                  {bet && (
                    <em>
                      {langN[i]} tokens{bet === l.id ? ' · your guess' : ''}
                    </em>
                  )}
                </span>
                {bet ? <Pieces enc={enc} text={l.text} /> : <span className="lang-text">{l.text}</span>}
                {bet && (
                  <span className="lang-bar">
                    <i style={{ width: `${(langN[i] / Math.max(...langN)) * 100}%` }} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      {id === 'cost' && (
        <>
          <div className="bill">
            <div className="bill-row">
              <small>People using the app each day</small>
              <div className="seg">
                {PEOPLE.map((p, i) => (
                  <button key={p} className={i === people ? 'seg--on' : ''} onClick={() => setPeople(i)}>
                    {p >= 1_000_000 ? '1M' : `${p / 1000}k`}
                  </button>
                ))}
              </div>
            </div>
            <div className="bill-row">
              <small>Which AI</small>
              <div className="seg">
                {MODELS.map((m) => (
                  <button key={m.id} className={m.id === modelId ? 'seg--on' : ''} onClick={() => setModelId(m.id)}>
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="bill-total">
              <div>
                <small>Original</small>
                <b>{money(perDay(wordyN))}</b>
                <span>a day · {wordyN} tokens</span>
              </div>
              <div className={shrunk ? 'bill-good' : ''}>
                <small>Yours</small>
                <b>{money(perDay(promptN))}</b>
                <span>a day · {promptN} tokens</span>
              </div>
            </div>
            <p className="bill-year">That’s {money(perDay(promptN) * 365)} a year, just to read this one message.</p>
          </div>
          <textarea className="lab-input" rows={6} value={prompt} onChange={(e) => setPrompt(e.target.value.slice(0, 800))} aria-label="The message to shrink" />
          <div className="tok-stage tok-stage--ai">
            <Pieces enc={enc} text={prompt} />
          </div>
          <button className="btn-link btn-link--muted" onClick={() => setPrompt(WORDY)}>
            ↺ Start over
          </button>
        </>
      )}

      {id === 'learned' && (
        <>
          <Learned term="Token">The piece of text an AI really reads and writes. Common words are one token, rare words are several. About 4 English letters make one token.</Learned>
          <Learned term="Priced by tokens">AI is paid for per token, in and out. Short, clear prompts cost less, run faster, and are a real skill.</Learned>
        </>
      )}
    </LabShell>
  )
}

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, NameIt, Pick, useSteps } from '../LabShell'
import { judge, lean, learn, pieces, wordsOf, type Example, type Label, type Notebook } from '../spam'
import type { LabProps } from './types'

const CHAPTERS = ['Teach Papi', 'Peek inside', 'Test it', 'The trap', 'Fix it']
const STEPS = [
  { id: 'intro', chapter: 0 },
  { id: 'label', chapter: 0 },
  { id: 'data', chapter: 0 },
  { id: 'peek', chapter: 1 },
  { id: 'test1', chapter: 2 },
  { id: 'test2', chapter: 2 },
  { id: 'own', chapter: 2 },
  { id: 'model', chapter: 2 },
  { id: 'trap', chapter: 3 },
  { id: 'how', chapter: 3 },
  { id: 'fix', chapter: 4 },
] as const

const S: Label = 'spam'
const F: Label = 'friend'
const NAME = { spam: 'Spam', friend: 'Friend' }
const ICON = { spam: '🚫', friend: '💛' }

/** The first eight messages the learner labels. In every one, "free" is spam. That is the trap. */
const FIRST: Example[] = [
  { text: 'You WON a free prize! Click now', label: S },
  { text: "Dinner at mom's tonight?", label: F },
  { text: 'Free gift card! Click to claim', label: S },
  { text: 'Running late, see you at school', label: F },
  { text: 'Happy birthday! See you tonight', label: F },
  { text: 'Win cash today! Free entry', label: S },
  { text: 'Claim your prize money now', label: S },
  { text: 'Can you call mom after school?', label: F },
]
/** Friendly messages that also say "free" and "lunch": the missing examples. */
const MORE: Example[] = [
  { text: "I'm free after work, call me", label: F },
  { text: 'Feel free to bring your sister', label: F },
  { text: 'Are we free on Sunday? Movie time!', label: F },
  { text: 'Lunch at my place tomorrow?', label: F },
]
const TEST1 = 'Click to win a free phone!'
const TEST2 = 'See you at dinner, mom'
const TRAP = 'Are you free for lunch?'
const STILL = 'Free prize! Click now'
const IDEAS = ['Win a free trip now', 'Mom says dinner is ready', 'Hello, how are you?']

const side = (p: number): Label => (p > 0.5 ? S : F)
const pct = (p: number) => Math.round(Math.max(p, 1 - p) * 100)
const list = (ws: string[]) => ws.map((w) => `“${w}”`).join(', ')

export function TeachLab({ lab, onExit, onFinish }: LabProps) {
  const { id, step, at, of, next, last } = useSteps(lab.id, STEPS)

  const [examples, setExamples] = useState<Example[]>([])
  const nb = useMemo(() => learn(examples), [examples])
  const [oops, setOops] = useState('')
  const [fresh, setFresh] = useState<string[]>([])
  const [leaving, setLeaving] = useState<Label | null>(null)

  const [peek, setPeek] = useState<string | null>(null)
  const [guess, setGuess] = useState<Label | null>(null)
  const [scanned, setScanned] = useState(false)
  const [own, setOwn] = useState('')
  const [asked, setAsked] = useState('')
  const [tried, setTried] = useState<string[]>([])
  const [how, setHow] = useState<'rule' | 'data' | null>(null)
  const [asking, setAsking] = useState(false)

  // Each new step starts clean.
  useEffect(() => {
    setOops('')
    setGuess(null)
    setScanned(false)
    setAsking(false)
    setFresh([])
  }, [id])

  const queue = id === 'fix' ? MORE : FIRST
  const done = id === 'fix' ? examples.length - FIRST.length : examples.length
  const current = queue[done]

  const label = (as: Label) => {
    if (!current || leaving) return
    if (as !== current.label) {
      setOops(current.label === S ? 'Look again. Is it trying to make you click or pay?' : 'Look again. Would a friend send this?')
      return
    }
    setOops('')
    setLeaving(as)
    setTimeout(() => {
      setFresh(wordsOf(current.text))
      setExamples((ex) => [...ex, current])
      setLeaving(null)
    }, 380)
  }

  const trapNow = judge(nb, TRAP)

  // ---------- What Papi says, the one task, and when the step is done ----------
  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined
  let hint = ''

  if (id === 'intro') {
    pose = 'oops'
    say = 'Help! My inbox is full of spam, and I can’t tell it from real messages.'
    ready = true
    cta = 'Teach Papi'
  } else if (id === 'label') {
    ready = done >= FIRST.length
    pose = ready ? 'happy' : done === 0 ? 'curious' : 'learning'
    say = ready ? 'That’s 8 examples. Look at my notebook: it is full of clues now!' : done === 0 ? 'Don’t give me rules. Just show me examples, and I’ll look for patterns.' : `Noted! ${list(fresh.slice(0, 3))} → my ${NAME[examples[examples.length - 1].label].toLowerCase()} list.`
    task = `Spam, or from a friend? (${done + 1} of ${FIRST.length})`
    win = 'You labelled 8 messages. Papi wrote down every word it saw.'
  } else if (id === 'data') {
    pose = 'proud'
    say = 'You never told me what spam looks like. You just showed me.'
    ready = true
  } else if (id === 'peek') {
    const t = peek ? nb.words[peek] : null
    ready = peek === 'free'
    pose = ready ? 'proud' : 'investigating'
    say = ready ? 'Yes! “free” was in 3 spam messages and 0 friend messages. So now it makes me suspicious.' : 'This is everything I learned. Each dot is one message where I saw that word.'
    task = 'Tap the word I now trust the least'
    win = 'Nobody wrote the rule “free = spam”. Papi found it in your examples. That is machine learning.'
    if (!ready && peek && t) hint = t.spam === 0 ? `“${peek}” only showed up in friend messages. Look at the red words.` : `“${peek}” was in ${t.spam} spam message${t.spam === 1 ? '' : 's'}. One word was in more.`
  } else if (id === 'test1' || id === 'test2') {
    const v = judge(nb, id === 'test1' ? TEST1 : TEST2)
    ready = scanned
    pose = scanned ? 'happy' : guess ? 'thinking' : 'curious'
    say = scanned ? `${ICON[side(v.p)]} ${NAME[side(v.p)]}! I’m ${pct(v.p)}% sure. I just added up the clues.` : guess ? 'Reading it word by word…' : id === 'test1' ? 'Exam time! Here is a message I have never seen before.' : 'One more new message. You know how I think now.'
    task = guess ? undefined : 'Predict: what will Papi say?'
    win = guess === side(v.p) ? 'You called it. You can read Papi’s mind: it adds up the word clues.' : `Surprise! The coloured words are the clues that pushed Papi to “${NAME[side(v.p)]}”.`
  } else if (id === 'own') {
    const v = asked ? judge(nb, asked) : null
    ready = scanned && tried.length > 0
    pose = !v || !scanned ? 'curious' : v.known === 0 ? 'oops' : 'happy'
    say = !v ? 'Now try to fool me. Write any message you like.' : !scanned ? 'Reading it word by word…' : v.known === 0 ? 'No clue! I have never seen any of these words.' : `${ICON[side(v.p)]} ${NAME[side(v.p)]}, ${pct(v.p)}% sure. Grey words are new to me, so I skip them.`
    task = 'Type a message and ask Papi'
    win = v && v.known === 0 ? 'Papi only knows the words in your 8 examples. More examples, more words.' : 'Papi judged a message nobody ever showed it. Try another, or continue.'
  } else if (id === 'model') {
    pose = 'proud'
    say = 'My notebook of clues has a real name.'
    ready = true
  } else if (id === 'trap') {
    ready = scanned
    pose = scanned ? 'oops' : guess === F ? 'thinking' : 'curious'
    say = scanned ? 'Uh oh. I saw “free” and shouted spam!' : guess === F ? 'A friend, of course. Now let me try…' : 'Your friend Maya sent this one.'
    task = guess === F ? 'Tap “Ask Papi”' : 'You decide first: spam, or from a friend?'
    win = 'Papi is wrong, but not broken. In your 8 examples, “free” was only ever in spam.'
    winIcon = '😬'
  } else if (id === 'how') {
    ready = how === 'data'
    pose = ready ? 'happy' : 'thinking'
    say = ready ? 'Yes please! Show me that friends say “free” too.' : 'I learned “free” = spam. How do we fix me?'
    task = 'Pick the fix'
    if (how === 'rule') hint = 'That is the old way: rules. You would need a new rule for every word, forever.'
    win = 'You don’t fix a model by rewriting it. You fix it with better examples.'
  } else if (id === 'fix') {
    const taught = done >= MORE.length
    ready = taught && scanned
    pose = ready ? 'happy' : taught ? 'thinking' : 'learning'
    say = ready ? `💛 Friend! And I still catch real spam. Thank you, teacher!` : taught ? 'I feel smarter. Ask me about Maya’s message again!' : done === 0 ? 'Here are some messages I never got to see.' : `“${fresh.includes('free') ? 'free' : 'lunch'}” from a friend! Watch my meter drop.`
    task = taught ? 'Tap “Ask Papi again”' : `Spam, or from a friend? (${done + 1} of ${MORE.length})`
    win = 'Same Papi, same code. Only the data changed, and the mistake is gone.'
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([
      `Labelled ${examples.length} messages: that was your training data`,
      `Papi learned ${Object.keys(nb.words).length} word clues from them, with no rules written`,
      tried.length ? `Tested it on your own message: “${tried[0].slice(0, 40)}”` : 'Tested it on messages it had never seen',
      'Caught the “free” mistake and fixed it with 4 better examples',
    ])
  }

  return (
    <LabShell
      lab={lab}
      chapters={CHAPTERS}
      chapter={step.chapter}
      at={at}
      of={of}
      stepKey={id}
      pose={pose}
      say={say}
      task={task}
      win={win}
      winIcon={winIcon}
      oops={oops || hint}
      ready={ready}
      cta={cta}
      onNext={onNext}
      onExit={onExit}
    >
      {id === 'intro' && (
        <div className="inbox" aria-label="Papi's inbox">
          {['You WON a free prize! Click now', "Dinner at mom's tonight?", 'Free gift card! Click to claim', 'Running late, see you at school'].map((t, i) => (
            <div key={t} className="sms sms--sm" style={{ animationDelay: `${0.15 + i * 0.18}s` }}>
              <span className="sms-ico">❓</span>
              {t}
            </div>
          ))}
          <p className="lab-note">You won’t write a single rule. You will teach Papi with examples.</p>
        </div>
      )}

      {(id === 'label' || id === 'fix') && (
        <>
          {id === 'fix' && <Meter label={`“${TRAP}”`} p={trapNow.p} />}
          {current ? (
            <>
              <div key={current.text} className={`sms sms--big ${leaving ? `sms--to-${leaving}` : ''} ${oops ? 'shake' : ''}`}>
                {current.text}
              </div>
              <div className="verdict-row">
                <button className="verdict-btn verdict-btn--spam" onClick={() => label(S)}>
                  🚫 Spam
                </button>
                <button className="verdict-btn verdict-btn--friend" onClick={() => label(F)}>
                  💛 Friend
                </button>
              </div>
            </>
          ) : id === 'fix' ? (
            <>
              <Scan key={asking ? 'go' : 'wait'} nb={nb} text={TRAP} play={asking} onDone={() => setScanned(true)} hideMeter />
              {!asking && (
                <button className="btn btn--gold btn--xl" onClick={() => setAsking(true)}>
                  🔍 Ask Papi again
                </button>
              )}
              {scanned && (
                <p className="still">
                  Still caught: “{STILL}” → <b>🚫 Spam, {pct(judge(nb, STILL).p)}% sure</b>
                </p>
              )}
            </>
          ) : null}
          <NotebookView nb={nb} fresh={fresh} only={id === 'fix' ? ['free', 'lunch', 'click', 'prize', ...fresh] : undefined} />
        </>
      )}

      {id === 'data' && (
        <NameIt emoji="🗂️" term="Training data" did="You made 8 pieces of it, one tap at a time.">
          Examples with the right answer attached. It is the only thing a model learns from.
        </NameIt>
      )}

      {id === 'peek' && <NotebookView nb={nb} fresh={[]} picked={peek} onPick={setPeek} big />}

      {(id === 'test1' || id === 'test2') && (
        <>
          <Scan key={id} nb={nb} text={id === 'test1' ? TEST1 : TEST2} play={guess !== null} onDone={() => setScanned(true)} />
          {!scanned && (
            <Pick
              options={[
                { id: S, label: 'Spam', emoji: '🚫' },
                { id: F, label: 'Friend', emoji: '💛' },
              ]}
              value={guess}
              onPick={setGuess}
            />
          )}
          <NotebookView nb={nb} fresh={[]} />
        </>
      )}

      {id === 'own' && (
        <>
          <form
            className="ask"
            onSubmit={(e) => {
              e.preventDefault()
              const t = own.trim()
              if (!t) return
              setScanned(false)
              setAsked(t)
              setTried((x) => [...x, t])
            }}
          >
            <input className="lab-input" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Type a message…" maxLength={80} aria-label="Your message" />
            <button className="btn btn--gold" disabled={!own.trim()}>
              Ask Papi
            </button>
          </form>
          <div className="chips">
            {IDEAS.map((t) => (
              <button key={t} className="chip chip--sm" onClick={() => setOwn(t)}>
                {t}
              </button>
            ))}
          </div>
          {asked && <Scan key={`${asked}-${tried.length}`} nb={nb} text={asked} play onDone={() => setScanned(true)} />}
        </>
      )}

      {id === 'model' && (
        <NameIt emoji="📒" term="Model" did={`Yours holds ${Object.keys(nb.words).length} word clues. A chatbot’s model holds billions of numbers.`}>
          What is left after training: the patterns found in the examples. It can judge things it has never seen.
        </NameIt>
      )}

      {id === 'trap' && (
        <>
          <Scan nb={nb} text={TRAP} play={asking} onDone={() => setScanned(true)} />
          {guess !== F ? (
            <Pick
              options={[
                { id: S, label: 'Spam', emoji: '🚫' },
                { id: F, label: 'Friend', emoji: '💛' },
              ]}
              value={guess}
              correct={F}
              onPick={(g) => {
                setGuess(g)
                setOops(g === F ? '' : 'Hmm. Maya is your friend, and she is only asking about lunch.')
              }}
            />
          ) : (
            !asking && (
              <button className="btn btn--gold btn--xl" onClick={() => setAsking(true)}>
                🔍 Ask Papi
              </button>
            )
          )}
          {scanned && <NotebookView nb={nb} fresh={[]} picked="free" only={['free', 'click', 'prize', 'mom', 'tonight']} />}
        </>
      )}

      {id === 'how' && (
        <>
          <div className="sms sms--big sms--wrong">
            {TRAP}
            <span className="sms-stamp">🚫 Papi said spam</span>
          </div>
          <Pick
            stack
            options={[
              { id: 'rule', label: 'Write a special rule: “free” is okay', emoji: '✍️' },
              { id: 'data', label: 'Show Papi more examples', emoji: '🗂️' },
            ]}
            value={how}
            correct="data"
            onPick={setHow}
          />
        </>
      )}
    </LabShell>
  )
}

// ---------- Pieces of the screen ----------

const tone = (l: number | null) => (l === null ? 'new' : l > 0.25 ? 'spam' : l < -0.25 ? 'friend' : 'even')

/** Papi's notebook: every word it has seen, with one dot per message it was in. */
function NotebookView({ nb, fresh, picked, onPick, big, only }: { nb: Notebook; fresh: string[]; picked?: string | null; onPick?: (w: string) => void; big?: boolean; only?: string[] }) {
  const words = Object.keys(nb.words)
    .filter((w) => !only || only.includes(w))
    .sort((a, b) => lean(nb, b)! - lean(nb, a)! || nb.words[b].spam + nb.words[b].friend - nb.words[a].spam - nb.words[a].friend)
  return (
    <section className={`notebook ${big ? 'notebook--big' : ''}`} aria-label="Papi's notebook">
      <header>
        <strong>📒 Papi’s notebook</strong>
        <small>
          <i className="dot dot--spam" /> seen in spam <i className="dot dot--friend" /> seen from a friend
        </small>
      </header>
      {words.length === 0 ? (
        <p className="notebook-empty">Empty. Papi knows nothing yet.</p>
      ) : (
        <div className="notebook-words">
          {words.map((w) => {
            const t = nb.words[w]
            const Tag = onPick ? 'button' : 'span'
            return (
              <Tag key={w} className={`nword nword--${tone(lean(nb, w))} ${fresh.includes(w) ? 'nword--fresh' : ''} ${picked === w ? 'nword--picked' : ''}`} onClick={onPick ? () => onPick(w) : undefined} aria-label={`${w}: in ${t.spam} spam and ${t.friend} friend messages`}>
                {w}
                <span className="dots-row" aria-hidden>
                  {Array.from({ length: t.spam }, (_, i) => (
                    <i key={`s${i}`} className="dot dot--spam" />
                  ))}
                  {Array.from({ length: t.friend }, (_, i) => (
                    <i key={`f${i}`} className="dot dot--friend" />
                  ))}
                </span>
              </Tag>
            )
          })}
        </div>
      )}
    </section>
  )
}

/** The spam meter: a marker that slides between Friend and Spam. */
function Meter({ p, label, quiet }: { p: number; label?: string; quiet?: boolean }) {
  return (
    <div className="spam-meter" role="img" aria-label={`Spam chance ${Math.round(p * 100)}%`}>
      {label && (
        <p className="spam-meter-label">
          Papi on {label}: <b>{Math.round(p * 100)}% spam</b>
        </p>
      )}
      <div className="spam-meter-track">
        <span className="spam-meter-end">💛</span>
        <span className="spam-meter-bar">
          <i className={`spam-meter-pin ${quiet ? 'spam-meter-pin--quiet' : ''}`} style={{ left: `${p * 100}%` }} />
        </span>
        <span className="spam-meter-end">🚫</span>
      </div>
    </div>
  )
}

/** Papi reads a message one word at a time. Each known word lights up in its colour and pushes the meter. */
function Scan({ nb, text, play, onDone, hideMeter }: { nb: Notebook; text: string; play: boolean; onDone: () => void; hideMeter?: boolean }) {
  const parts = useMemo(() => pieces(text), [text])
  const verdict = useMemo(() => judge(nb, text), [nb, text])
  const [n, setN] = useState(0)
  const cb = useRef(onDone)
  cb.current = onDone
  useEffect(() => {
    if (!play) return
    if (n >= parts.length) {
      const t = setTimeout(() => cb.current(), 350)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setN((x) => x + 1), n === 0 ? 450 : 420)
    return () => clearTimeout(t)
  }, [play, n, parts.length])
  const finished = play && n >= parts.length
  const p = n === 0 ? 0.5 : verdict.trail[n - 1]
  const who = verdict.p > 0.5 ? 'spam' : 'friend'
  return (
    <div className={`scan ${finished ? `scan--${verdict.known === 0 ? 'none' : who}` : ''}`}>
      <p className="scan-text">
        {parts.map((pc, i) => {
          const t = pc.word ? nb.words[pc.word] : null
          const cls = i >= n ? '' : !pc.word ? 'sw--skip' : `sw--${tone(lean(nb, pc.word))}`
          return (
            <span key={i} className={`sw ${cls} ${i === n - 1 && !finished ? 'sw--now' : ''}`}>
              {pc.raw}
              {i < n && t && (
                <span className="dots-row" aria-hidden>
                  {Array.from({ length: t.spam }, (_, k) => (
                    <i key={`s${k}`} className="dot dot--spam" />
                  ))}
                  {Array.from({ length: t.friend }, (_, k) => (
                    <i key={`f${k}`} className="dot dot--friend" />
                  ))}
                </span>
              )}
              {i < n && pc.word && !t && <span className="sw-q">new</span>}
            </span>
          )
        })}
      </p>
      {!hideMeter && play && <Meter p={p} quiet={!play} />}
      {finished && (
        <p className="scan-verdict" role="status">
          {verdict.known === 0 ? '🤷 No clue. All new words.' : `${ICON[who]} ${NAME[who]} · ${pct(verdict.p)}% sure`}
        </p>
      )}
    </div>
  )
}

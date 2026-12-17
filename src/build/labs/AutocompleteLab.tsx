import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'empty', chapter: 0 },
  { id: 'feed', chapter: 1 },
  { id: 'guess', chapter: 1 },
  { id: 'type', chapter: 2 },
  { id: 'story', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

type Book = { id: string; emoji: string; label: string; text: string }

const BOOKS: Book[] = [
  {
    id: 'tale',
    emoji: '🦊',
    label: 'Fairy tale',
    text: `Once upon a time there was a little fox who lived in the forest. The little fox loved to run in the forest at night. One night the little fox saw a light in the sky. The light was a tiny star that had fallen into the forest. The star was cold and the star was scared. The little fox said, I will take you home. So the little fox and the star walked to the top of the hill. At the top of the hill the fox jumped as high as he could. The star flew back into the sky. Every night after that, the star was the brightest light in the sky, and the little fox was the happiest fox in the forest. Once upon a time there was a happy fox who looked at the sky every night.`,
  },
  {
    id: 'football',
    emoji: '⚽',
    label: 'Football diary',
    text: `Today we played football after school. I played in goal and I saved three shots. Then I played up front and I scored a goal. We won the game three to two. Our coach said we played really well today. Tomorrow we play football again, against the team from the next town. They are a really good team. I want to score a goal again. After the game we had pizza with the whole team. I love football and I love pizza. Next week we play in the big cup game. I think we can win the cup if we play really well. My dad will watch the game and my sister will watch the game too.`,
  },
  {
    id: 'kitchen',
    emoji: '🍳',
    label: 'Recipe book',
    text: `To make pancakes, mix the flour and the milk in a big bowl. Add one egg and a pinch of salt. Mix it well until it is smooth. Heat a little butter in the pan. Pour a spoon of the mix into the pan. Cook it for one minute, then turn it over. Cook it for one more minute. Serve the pancakes with honey or with fresh fruit. To make tea, boil the water and pour the water over the tea bag. Wait for three minutes. Add a little milk and a spoon of honey. Serve the tea with the pancakes.`,
  },
]

const tokens = (t: string) => t.toLowerCase().match(/[a-z']+/g) ?? []

type Model = { pairs: Map<string, Map<string, number>>; words: number }

function learn(text: string): Model {
  const w = tokens(text)
  const pairs = new Map<string, Map<string, number>>()
  for (let i = 0; i < w.length - 1; i++) {
    const m = pairs.get(w[i]) ?? new Map<string, number>()
    m.set(w[i + 1], (m.get(w[i + 1]) ?? 0) + 1)
    pairs.set(w[i], m)
  }
  return { pairs, words: w.length }
}

const pairCount = (m: Model) => [...m.pairs.values()].reduce((a, x) => a + [...x.values()].reduce((p, q) => p + q, 0), 0)

/** The words most often seen after `prev`, with how many times each was seen. */
function suggest(model: Model | null, prev: string | undefined, k = 3) {
  const m = model && prev ? model.pairs.get(prev) : undefined
  if (!m) return []
  const total = [...m.values()].reduce((a, b) => a + b, 0)
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([word, n]) => ({ word, n, pct: Math.round((n / total) * 100) }))
}

/** Picks one of the top guesses. Likelier words get picked more often, like a real language model. */
function pick(options: { word: string; n: number }[]) {
  const total = options.reduce((a, o) => a + o.n, 0)
  let r = Math.random() * total
  for (const o of options) {
    r -= o.n
    if (r <= 0) return o.word
  }
  return options[0].word
}

const shuffle = <T,>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5)

type Round = { word: string; options: string[]; answer: string; chosen?: string }

/** Three "what comes next?" questions built from what the keyboard actually read. */
function makeRounds(model: Model): Round[] {
  const candidates = [...model.pairs.entries()]
    .filter(([w, m]) => m.size >= 2 && w.length > 2 && Math.max(...m.values()) >= 2 && [...m.values()].sort((a, b) => b - a)[0] > [...m.values()].sort((a, b) => b - a)[1])
    .map(([w]) => w)
  const allWords = [...model.pairs.keys()].filter((w) => w.length > 2)
  return shuffle(candidates)
    .slice(0, 3)
    .map((word) => {
      const s = suggest(model, word, 3)
      const answer = s[0].word
      const others = s.slice(1).map((x) => x.word)
      while (others.length < 2) {
        const r = allWords[Math.floor(Math.random() * allWords.length)]
        if (r !== answer && !others.includes(r)) others.push(r)
      }
      return { word, answer, options: shuffle([answer, ...others.slice(0, 2)]) }
    })
}

type Story = { book: string; words: string[] }

export function AutocompleteLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [books, setBooks] = useState<Book[]>([])
  const [own, setOwn] = useState('')
  const [reading, setReading] = useState<{ book: Book; at: number } | null>(null)
  const [typed, setTyped] = useState('')
  const [accepted, setAccepted] = useState(0)
  const [rounds, setRounds] = useState<Round[]>([])
  const [ri, setRi] = useState(0)
  const [storyBook, setStoryBook] = useState<string | null>(null)
  const [start, setStart] = useState('the')
  const [writing, setWriting] = useState<Story | null>(null)
  const [stories, setStories] = useState<Story[]>([])
  const [cands, setCands] = useState<{ word: string; pct: number }[]>([])
  const [chosen, setChosen] = useState('')
  const stopWrite = useRef(false)

  const allText = books.map((b) => b.text).join('\n')
  const model = useMemo(() => (allText ? learn(allText) : null), [allText])
  const doneReading = !!model && !reading

  // The reading animation: words light up one by one as the keyboard counts pairs.
  useEffect(() => {
    if (!reading) return
    const n = tokens(reading.book.text).length
    if (reading.at >= n) {
      setBooks((bs) => [...bs, reading.book])
      setReading(null)
      return
    }
    const t = setTimeout(() => setReading({ ...reading, at: Math.min(n, reading.at + Math.max(2, Math.ceil(n / 60))) }), 30)
    return () => clearTimeout(t)
  }, [reading])

  useEffect(() => {
    if (id === 'guess' && model && rounds.length === 0) setRounds(makeRounds(model))
  }, [id, model, rounds.length])

  useEffect(() => {
    if (id === 'story' && !storyBook && books.length) setStoryBook(books[0].id)
  }, [id, storyBook, books])

  useEffect(() => () => void (stopWrite.current = true), [])

  const read = (b: Book) => !reading && !books.some((x) => x.id === b.id) && setReading({ book: b, at: 0 })

  const write = async () => {
    const book = books.find((b) => b.id === storyBook)
    if (!book) return
    const m = learn(book.text)
    stopWrite.current = false
    const words = [start]
    setWriting({ book: book.id, words: [...words] })
    for (let i = 0; i < 14 && !stopWrite.current; i++) {
      const s = suggest(m, words.at(-1), 3)
      if (!s.length) break
      setCands(s)
      await new Promise((r) => setTimeout(r, 350))
      const w = pick(s)
      setChosen(w)
      await new Promise((r) => setTimeout(r, 300))
      words.push(w)
      setWriting({ book: book.id, words: [...words] })
      setChosen('')
    }
    setCands([])
    setWriting(null)
    setStories((ss) => [...ss.filter((s) => s.book !== book.id), { book: book.id, words }])
  }

  const prev = tokens(typed).at(-1)
  const endsWithSpace = /\s$/.test(typed)
  const sugg = endsWithSpace ? suggest(model, prev) : []
  const round = rounds[ri]
  const score = rounds.filter((r) => r.chosen === r.answer).length
  const bookName = (bid: string) => books.find((b) => b.id === bid)?.label ?? ''
  const startWords = model ? ['the', 'i', 'a', 'we', 'once'].filter((w) => model.pairs.has(w)).slice(0, 4) : []

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'empty') {
    pose = 'curious'
    say = 'Your phone guesses your next word as you type. This keyboard has never read anything. Let’s see what it guesses.'
    task = 'Type a few words, then a space'
    ready = tokens(typed).length >= 2 && endsWithSpace
    win = 'Nothing. To guess what comes next, it first has to read some text.'
    winIcon = '🫥'
  } else if (id === 'feed') {
    pose = reading ? 'learning' : 'building'
    say = reading ? 'Reading… it notes which word comes after which.' : 'Give it a book to read. Watch what it does with each word.'
    task = 'Pick a book, or paste your own writing'
    ready = doneReading
    win = model ? `It read ${model.words} words and wrote down ${pairCount(model)} word pairs, like “once → upon”. That list is its whole brain.` : ''
    winIcon = '📖'
  } else if (id === 'guess') {
    pose = round?.chosen ? (round.chosen === round.answer ? 'proud' : 'oops') : 'thinking'
    say = 'Quiz time! Can you guess what the keyboard will suggest?'
    task = `Answer all 3 (${rounds.filter((r) => r.chosen).length} of 3)`
    ready = rounds.length > 0 && rounds.every((r) => r.chosen)
    win = `You got ${score} of 3. You just thought like the keyboard: which word did I see most often after this one?`
    winIcon = '🧠'
  } else if (id === 'type') {
    pose = accepted ? 'proud' : 'happy'
    say = 'Now it has read something. Type again, and tap its suggestions.'
    task = `Tap 3 suggestions (${Math.min(accepted, 3)} of 3)`
    ready = accepted >= 3
    win = 'It guesses from what it read. Nothing else.'
  } else if (id === 'story') {
    const doneBooks = new Set(stories.map((s) => s.book))
    pose = doneBooks.size >= 2 ? 'proud' : writing ? 'thinking' : 'excited'
    say = writing ? 'Watch: it guesses a word, picks one, then guesses again.' : books.length < 2 ? 'Now let it write a whole story by itself. Then give it a different book, and try again.' : 'Let it write a story by itself. Then switch the book and let it write again.'
    task = !stories.length ? 'Press “Let it write”' : doneBooks.size < 2 ? (books.length < 2 ? 'Give it a second book, then let it write' : 'Switch the book, then let it write again') : undefined
    ready = doneBooks.size >= 2 && !writing
    win = 'Same start, two very different stories. It can only write like what it read. Big chatbots read most of the internet, so they can write about almost anything.'
    winIcon = '✨'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you built has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Your keyboard read ${model?.words ?? 0} words from ${books.length} book${books.length === 1 ? '' : 's'}`, `You scored ${score} of 3 guessing its next word`, `It wrote ${stories.length} stories by guessing one word at a time`])
  }

  const keyboard = (
    <div className="phone">
      <div className="phone-head">💬 New message</div>
      <div className="phone-msg">{typed || <span className="phone-ph">Start typing…</span>}</div>
      <div className="kb">
        <div className="kb-bar" aria-live="polite">
          {sugg.length ? (
            sugg.map((s) => (
              <button
                key={s.word}
                className="kb-sugg"
                onClick={() => {
                  setTyped((t) => `${t}${s.word} `)
                  setAccepted((n) => n + 1)
                }}
              >
                {s.word}
              </button>
            ))
          ) : (
            <span className="kb-none">{!model ? 'No suggestions' : !endsWithSpace ? 'Type a space…' : 'Never read this word'}</span>
          )}
        </div>
        <input className="kb-text" value={typed} onChange={(e) => setTyped(e.target.value.slice(0, 200))} placeholder={id === 'type' ? 'Try “the ”' : 'Type here…'} aria-label="Type here" autoCapitalize="none" />
      </div>
    </div>
  )

  const shelf = (
    <div className="books">
      {BOOKS.map((b) => {
        const got = books.some((x) => x.id === b.id)
        return (
          <button key={b.id} className={`book ${got ? 'book--read' : ''} ${reading?.book.id === b.id ? 'book--reading' : ''}`} disabled={got || !!reading} onClick={() => read(b)}>
            <span className="book-emoji">{b.emoji}</span>
            <span>{b.label}</span>
            <small>{got ? '✓ read' : `${tokens(b.text).length} words`}</small>
          </button>
        )
      })}
    </div>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {(id === 'empty' || id === 'type') && keyboard}

      {id === 'feed' && (
        <>
          {shelf}
          {reading ? (
            <ReadingView book={reading.book} at={reading.at} />
          ) : model ? (
            <div className="brain">
              <p className="brain-title">🧠 The keyboard’s brain: word pairs it counted</p>
              <div className="brain-pairs">
                {[...model.pairs.entries()]
                  .flatMap(([a, m]) => [...m.entries()].map(([b, n]) => ({ a, b, n })))
                  .sort((x, y) => y.n - x.n)
                  .slice(0, 12)
                  .map((p) => (
                    <span key={`${p.a}-${p.b}`} className="pair">
                      {p.a} → {p.b} <b>×{p.n}</b>
                    </span>
                  ))}
              </div>
            </div>
          ) : (
            <form
              className="feed-own"
              onSubmit={(e) => {
                e.preventDefault()
                if (tokens(own).length >= 20) read({ id: 'own', emoji: '✍️', label: 'Your writing', text: own })
              }}
            >
              <textarea className="lab-input" rows={3} value={own} onChange={(e) => setOwn(e.target.value.slice(0, 5000))} placeholder="Or paste your own writing (at least 20 words)…" aria-label="Your own writing" />
              <button className="btn btn--gold" disabled={tokens(own).length < 20}>
                ✍️ Read my writing
              </button>
            </form>
          )}
        </>
      )}

      {id === 'guess' && round && (
        <div className="quiz">
          <div className="quiz-dots">
            {rounds.map((r, i) => (
              <span key={i} className={`quiz-dot ${r.chosen ? (r.chosen === r.answer ? 'quiz-dot--right' : 'quiz-dot--wrong') : i === ri ? 'quiz-dot--now' : ''}`} />
            ))}
          </div>
          <p className="quiz-q">
            After “<b>{round.word}</b>”, which word will it suggest first?
          </p>
          <div className="options options--row3">
            {round.options.map((o) => (
              <button
                key={o}
                className={`option ${round.chosen ? (o === round.answer ? 'right' : o === round.chosen ? 'wrong' : 'dim') : ''}`}
                disabled={!!round.chosen}
                onClick={() => setRounds((rs) => rs.map((r, i) => (i === ri ? { ...r, chosen: o } : r)))}
              >
                {o}
              </button>
            ))}
          </div>
          {round.chosen && (
            <>
              <div className="peek-table">
                <p>What it read after “{round.word}”:</p>
                {suggest(model, round.word, 4).map((s) => (
                  <div key={s.word} className="peek-row">
                    <span>{s.word}</span>
                    <i style={{ width: `${Math.max(6, s.pct)}%` }} />
                    <small>
                      {s.n} time{s.n === 1 ? '' : 's'}
                    </small>
                  </div>
                ))}
              </div>
              {ri < rounds.length - 1 && (
                <button className="btn btn--primary btn--xl" onClick={() => setRi((i) => i + 1)}>
                  Next question →
                </button>
              )}
            </>
          )}
        </div>
      )}

      {id === 'story' && (
        <>
          {books.length < 2 && !writing && stories.length > 0 && shelf}
          {reading && <ReadingView book={reading.book} at={reading.at} />}
          <div className="story-controls">
            <div className="story-row">
              <small>Book</small>
              {books.map((b) => (
                <button key={b.id} className={`chip-q ${storyBook === b.id ? 'chip-q--on' : ''}`} disabled={!!writing} onClick={() => setStoryBook(b.id)}>
                  {b.emoji} {b.label}
                </button>
              ))}
            </div>
            <div className="story-row">
              <small>First word</small>
              {startWords.map((w) => (
                <button key={w} className={`chip-q ${start === w ? 'chip-q--on' : ''}`} disabled={!!writing} onClick={() => setStart(w)}>
                  {w}
                </button>
              ))}
            </div>
          </div>
          <div className="story-live">
            <div className="kb-bar">
              {cands.length ? (
                cands.map((c) => (
                  <span key={c.word} className={`kb-sugg ${chosen === c.word ? 'kb-sugg--picked' : ''}`}>
                    {c.word}
                    <small>{c.pct}%</small>
                  </span>
                ))
              ) : (
                <span className="kb-none">Its guesses show here</span>
              )}
            </div>
            <p className="story-text">{writing ? writing.words.join(' ') : stories.find((s) => s.book === storyBook)?.words.join(' ') ?? '…'}</p>
          </div>
          {!writing && (
            <button className="btn btn--gold btn--xl" onClick={write} disabled={!storyBook || !!reading || !model?.pairs.has(start)}>
              ✨ Let it write
            </button>
          )}
          {stories.length >= 2 && !writing && (
            <div className="compare">
              <p className="compare-q">Same start, different books</p>
              <div className="compare-cols">
                {stories.slice(-2).map((s) => (
                  <div key={s.book} className="compare-col compare-col--after">
                    <small>{bookName(s.book)}</small>
                    <p>{s.words.join(' ')}…</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {id === 'learned' && (
        <Learned term="Next-word prediction">
          Guess the next word from patterns in the text it read, then guess again, and again. Your keyboard looks one word back. A chatbot looks at everything so far, and read billions of words, but it writes the same way: one word at a time.
        </Learned>
      )}
    </LabShell>
  )
}

function ReadingView({ book, at }: { book: Book; at: number }) {
  const words = tokens(book.text)
  const from = Math.max(0, at - 14)
  return (
    <div className="reading">
      <p className="reading-text">
        {words.slice(from, at + 6).map((w, i) => (
          <span key={from + i} className={from + i < at - 1 ? 'r-done' : from + i <= at ? 'r-now' : ''}>
            {w}{' '}
          </span>
        ))}
      </p>
      {at > 1 && (
        <p className="reading-pair">
          noted: <b>{words[at - 2]}</b> → <b>{words[at - 1]}</b>
        </p>
      )}
      <div className="meter meter--thin">
        <div className="meter-fill" style={{ width: `${(at / words.length) * 100}%` }} />
        <span className="meter-label">
          {at} of {words.length} words read
        </span>
      </div>
    </div>
  )
}

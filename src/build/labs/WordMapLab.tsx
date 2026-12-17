import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import { mb, type Progress } from '../local'
import { cosine, embed, loadEmbedder, project2d } from '../senses'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'numbers', chapter: 0 },
  { id: 'close', chapter: 0 },
  { id: 'map', chapter: 1 },
  { id: 'math', chapter: 1 },
  { id: 'search', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const GROUPS = [
  { id: 'animals', emoji: '🐾', label: 'Animals', color: '#3fbf98', words: ['dog', 'cat', 'lion', 'horse'] },
  { id: 'food', emoji: '🍕', label: 'Food', color: '#ff7f6e', words: ['pizza', 'apple', 'bread', 'cake'] },
  { id: 'travel', emoji: '🚗', label: 'Travel', color: '#4b32c3', words: ['car', 'bus', 'train', 'airplane'] },
  { id: 'feelings', emoji: '💛', label: 'Feelings', color: '#e0a800', words: ['happy', 'sad', 'angry', 'scared'] },
]

/** Words the word-maths answer can land on. */
const VOCAB = [
  'queen', 'princess', 'prince', 'king', 'woman', 'man', 'girl', 'boy', 'kitten', 'puppy', 'cub', 'foal', 'cat', 'dog', 'lion', 'horse',
  'tokyo', 'rome', 'paris', 'london', 'delhi', 'berlin', 'japan', 'italy', 'france', 'india', 'germany',
  'mother', 'father', 'daughter', 'son', 'aunt', 'uncle', 'sister', 'brother', 'actress', 'actor', 'waiter', 'waitress',
  'ice', 'water', 'steam', 'snow', 'rain', 'sun', 'moon', 'night', 'day', 'winter', 'summer', 'hot', 'cold',
]

const PUZZLES: [string, string, string][] = [
  ['king', 'man', 'woman'],
  ['puppy', 'dog', 'cat'],
  ['paris', 'france', 'italy'],
]

const ITEMS = [
  { emoji: '🍲', text: 'Hot tomato soup' },
  { emoji: '🍦', text: 'Mango ice cream' },
  { emoji: '🎂', text: 'Chocolate birthday cake' },
  { emoji: '🥗', text: 'Fresh green salad' },
  { emoji: '🍜', text: 'Spicy chilli noodles' },
  { emoji: '🧃', text: 'Cold lemon juice' },
  { emoji: '🥞', text: 'Pancakes with honey' },
  { emoji: '🍛', text: 'Chicken curry with rice' },
]

const words = (t: string) => t.toLowerCase().match(/[a-z]+/g) ?? []
const STOP = new Set('a an the for of with to and or in on is it its i me my some something that when what want'.split(' '))
const keywordHits = (q: string, item: string) => {
  const iw = new Set(words(item).map((w) => w.replace(/s$/, '')))
  return words(q).filter((w) => !STOP.has(w) && iw.has(w.replace(/s$/, ''))).length
}

/** A word's 384 numbers, drawn as a barcode: up for positive, down for negative. */
function Barcode({ v }: { v: Float32Array }) {
  let max = 0
  v.forEach((x) => (max = Math.max(max, Math.abs(x))))
  return (
    <svg className="barcode" viewBox={`0 0 ${v.length} 40`} preserveAspectRatio="none" aria-hidden>
      {Array.from(v, (x, i) => (
        <rect key={i} x={i} width={0.8} y={x > 0 ? 20 - (x / max) * 19 : 20} height={(Math.abs(x) / max) * 19} fill={x > 0 ? '#4b32c3' : '#ff7f6e'} />
      ))}
    </svg>
  )
}

type Dot = { word: string; group?: string; v: Float32Array; mine?: boolean }

export function WordMapLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [model, setModel] = useState<'none' | 'loading' | 'ready' | 'error'>('none')
  const [dl, setDl] = useState<Progress>({ loaded: 0, total: 0 })
  const [word, setWord] = useState('')
  const [vec, setVec] = useState<{ word: string; v: Float32Array } | null>(null)
  const [pair, setPair] = useState<[string, string]>(['dog', 'puppy'])
  const [pairV, setPairV] = useState<[Float32Array, Float32Array] | null>(null)
  const [foundClose, setFoundClose] = useState<string | null>(null)
  const [foundFar, setFoundFar] = useState<string | null>(null)
  const [dots, setDots] = useState<Dot[]>([])
  const [newWord, setNewWord] = useState('')
  const [bet, setBet] = useState<string | null>(null)
  const [placed, setPlaced] = useState<{ word: string; bet: string; real: string }[]>([])
  const [puzzle, setPuzzle] = useState<[string, string, string]>(PUZZLES[0])
  const [answer, setAnswer] = useState<{ q: string; top: { word: string; score: number }[] } | null>(null)
  const [solved, setSolved] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ q: string; meaning: { i: number; score: number }[]; keyword: number[] } | null>(null)
  const [searchWin, setSearchWin] = useState(false)
  const [busy, setBusy] = useState(false)

  const getModel = async () => {
    setModel('loading')
    try {
      await loadEmbedder(setDl)
      setModel('ready')
    } catch {
      setModel('error')
    }
  }

  const toNumbers = async (w: string) => {
    if (!w.trim()) return
    setBusy(true)
    setVec({ word: w.trim(), v: await embed(w) })
    setBusy(false)
  }

  // Closeness of the two words, live.
  useEffect(() => {
    if (id !== 'close' || model !== 'ready' || !pair[0].trim() || !pair[1].trim()) return
    let off = false
    const t = setTimeout(async () => {
      const [a, b] = await Promise.all([embed(pair[0]), embed(pair[1])])
      if (off) return
      setPairV([a, b])
      const c = cosine(a, b)
      const label = `${pair[0].trim()} + ${pair[1].trim()}`
      if (pair[0].trim().toLowerCase() !== pair[1].trim().toLowerCase()) {
        if (c >= 0.6) setFoundClose((f) => f ?? label)
        if (c <= 0.2) setFoundFar((f) => f ?? label)
      }
    }, 350)
    return () => {
      off = true
      clearTimeout(t)
    }
  }, [pair, id, model])

  // The starting map.
  useEffect(() => {
    if (id !== 'map' || dots.length) return
    Promise.all(GROUPS.flatMap((g) => g.words.map(async (w) => ({ word: w, group: g.id, v: await embed(w) })))).then(setDots)
  }, [id, dots.length])

  const xy = useMemo(() => {
    const p = project2d(dots.map((d) => d.v))
    if (!p.length) return []
    const xsv = p.map((q) => q[0])
    const ysv = p.map((q) => q[1])
    const [x0, x1, y0, y1] = [Math.min(...xsv), Math.max(...xsv), Math.min(...ysv), Math.max(...ysv)]
    const pts = p.map(([x, y]) => [16 + ((x - x0) / (x1 - x0 || 1)) * 68, 9 + ((y - y0) / (y1 - y0 || 1)) * 82])
    // Nudge labels apart so close words stay readable, without moving them far from their spot.
    for (let round = 0; round < 40; round++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[j][0] - pts[i][0]
          const dy = pts[j][1] - pts[i][1]
          if (Math.abs(dx) < 20 && Math.abs(dy) < 8) {
            const need = 8 - Math.abs(dy) + 0.2
            const s = dy >= 0 ? 1 : -1
            const clamp = (v: number) => Math.min(93, Math.max(6, v))
            const a = clamp(pts[i][1] - (s * need) / 2)
            const moved = Math.abs(a - pts[i][1])
            pts[i][1] = a
            pts[j][1] = clamp(pts[j][1] + s * (need - moved))
          }
        }
      }
    }
    return pts
  }, [dots])

  const groupOf = (v: Float32Array) => {
    let best = GROUPS[0].id
    let bs = -2
    for (const g of GROUPS) {
      const members = dots.filter((d) => d.group === g.id)
      const s = members.reduce((a, d) => a + cosine(d.v, v), 0) / (members.length || 1)
      if (s > bs) {
        bs = s
        best = g.id
      }
    }
    return best
  }

  const drop = async () => {
    const w = newWord.trim().toLowerCase()
    if (!w || !bet || dots.some((d) => d.word === w)) return
    setBusy(true)
    const v = await embed(w)
    const real = groupOf(v)
    setDots((ds) => [...ds, { word: w, v, mine: true, group: real }])
    setPlaced((p) => [...p, { word: w, bet, real }])
    setNewWord('')
    setBet(null)
    setBusy(false)
  }

  const solve = async (p: [string, string, string]) => {
    setBusy(true)
    const [a, b, c] = await Promise.all(p.map((w) => embed(w)))
    const target = a.map((x, i) => x - b[i] + c[i])
    let n = 0
    target.forEach((x) => (n += x * x))
    const t = target.map((x) => x / Math.sqrt(n))
    const cands = [...new Set([...VOCAB, ...dots.map((d) => d.word)])].filter((w) => !p.includes(w))
    const scored = await Promise.all(cands.map(async (w) => ({ word: w, score: cosine(await embed(w), t) })))
    scored.sort((x, y) => y.score - x.score)
    setAnswer({ q: p.join(','), top: scored.slice(0, 3) })
    setSolved((s) => (s.includes(p.join(',')) ? s : [...s, p.join(',')]))
    setBusy(false)
  }

  const search = async () => {
    const q = query.trim()
    if (!q) return
    setBusy(true)
    const qv = await embed(q)
    const meaning = (await Promise.all(ITEMS.map(async (it, i) => ({ i, score: cosine(qv, await embed(it.text)) })))).sort((a, b) => b.score - a.score)
    const keyword = ITEMS.map((it, i) => ({ i, h: keywordHits(q, it.text) }))
      .filter((x) => x.h > 0)
      .sort((a, b) => b.h - a.h)
      .map((x) => x.i)
    setResults({ q, meaning, keyword })
    if (keyword.length === 0 && meaning[0].score >= 0.25) setSearchWin(true)
    setBusy(false)
  }

  const closeness = pairV ? cosine(pairV[0], pairV[1]) : null
  const right = placed.filter((p) => p.bet === p.real).length

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'numbers') {
    pose = vec ? 'excited' : 'curious'
    say = 'A computer only understands numbers. So how can an AI know that “puppy” means almost the same as “dog”? Let’s look inside.'
    task = model !== 'ready' ? 'Download the meaning model' : !vec ? 'Type a word and turn it into numbers' : undefined
    ready = !!vec
    win = `“${vec?.word}” became 384 numbers. Each bar is one number. Together they hold its meaning. This list is called an embedding.`
    winIcon = '🔢'
  } else if (id === 'close') {
    pose = foundClose && foundFar ? 'proud' : 'investigating'
    say = 'Two words with similar meaning get similar numbers. The meter compares them. Try your own pairs!'
    task = `Find a pair that is 60% close or more ${foundClose ? '✓' : ''}, and one 20% or less ${foundFar ? '✓' : ''}`
    ready = !!foundClose && !!foundFar
    win = `Close: ${foundClose}. Far: ${foundFar}. Nobody told the AI these meanings. It learned them from billions of sentences.`
    winIcon = '📏'
  } else if (id === 'map') {
    pose = placed.length ? (placed.at(-1)!.bet === placed.at(-1)!.real ? 'proud' : 'oops') : 'curious'
    say = 'Here are 16 words on a map, placed only by their numbers. Similar meanings cluster together. Now add your own words!'
    task = `Add 3 words: guess the group first, then drop it (${placed.length} of 3)`
    ready = placed.length >= 3
    win = `You guessed ${right} of ${placed.length}. The AI put each word next to words with similar meaning, just from its numbers.`
    winIcon = '🗺️'
  } else if (id === 'math') {
    pose = answer ? 'excited' : 'thinking'
    say = 'Here is the magic trick. You can do maths with meanings!'
    task = `Try 2 word puzzles (${Math.min(solved.length, 2)} of 2)`
    ready = solved.length >= 2
    win = 'Take one meaning away, add another, and the numbers move in that direction. Meaning has directions in this number space.'
    winIcon = '✨'
  } else if (id === 'search') {
    pose = searchWin ? 'level-up' : 'investigating'
    say = 'Now use it for something real: a food app’s search box. Search for what you feel like, without using the food’s name.'
    task = !searchWin ? 'Find a dish where word search finds nothing, but meaning search gets it' : undefined
    ready = searchWin
    win = 'Word search looks for the same letters. Meaning search compares numbers, so it understands what you meant. This is how modern search, and RAG, works.'
    winIcon = '🔍'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'Two big words you now own.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Turned words into 384 numbers each`, `Placed ${placed.length} words on a meaning map, guessing ${right} right`, 'Built a search that understands meaning, not just letters'])
  }

  const group = (gid: string) => GROUPS.find((g) => g.id === gid)!

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'numbers' && (
        <>
          {model !== 'ready' ? (
            <div className="gate">
              <p className="gate-what">
                📦 <strong>A real meaning model (MiniLM), about 23 MB</strong>
              </p>
              <p>It learned from over a billion sentences. It runs on your device.</p>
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
          ) : (
            <>
              <form
                className="rule-own"
                onSubmit={(e) => {
                  e.preventDefault()
                  toNumbers(word)
                }}
              >
                <input className="lab-input" value={word} onChange={(e) => setWord(e.target.value.slice(0, 30))} placeholder="Try “puppy”" aria-label="A word" autoFocus />
                <button className="btn btn--gold" disabled={!word.trim() || busy}>
                  🔢 Turn into numbers
                </button>
              </form>
              {vec && (
                <div className="emb">
                  <div className="emb-pipe">
                    <span className="emb-word">{vec.word}</span>
                    <span aria-hidden>→</span>
                    <span className="emb-box">🧠 meaning model</span>
                    <span aria-hidden>→</span>
                    <span className="emb-word">384 numbers</span>
                  </div>
                  <Barcode v={vec.v} />
                  <p className="emb-nums">
                    {Array.from(vec.v.slice(0, 6), (x) => x.toFixed(3)).join(', ')}, … and 378 more
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}

      {id === 'close' && (
        <>
          <div className="pair-in">
            <input className="lab-input" value={pair[0]} onChange={(e) => setPair([e.target.value.slice(0, 30), pair[1]])} aria-label="First word" />
            <input className="lab-input" value={pair[1]} onChange={(e) => setPair([pair[0], e.target.value.slice(0, 30)])} aria-label="Second word" />
          </div>
          {pairV && (
            <div className="emb">
              <small className="emb-label">{pair[0]}</small>
              <Barcode v={pairV[0]} />
              <small className="emb-label">{pair[1]}</small>
              <Barcode v={pairV[1]} />
            </div>
          )}
          {closeness !== null && (
            <div className="close-meter">
              <small>How close in meaning</small>
              <div className="meter">
                <div className="meter-fill" style={{ width: `${Math.max(3, Math.min(100, closeness * 100))}%` }} />
                <span className="meter-label">{Math.round(closeness * 100)}%</span>
              </div>
            </div>
          )}
          {(
            [
              ['Try close', '🤝', [['king', 'queen'], ['happy', 'joyful'], ['cold', 'ice']]],
              ['Try far apart (under 20%)', '🌌', [['teacup', 'tornado'], ['pencil', 'volcano'], ['button', 'jungle']]],
            ] as [string, string, [string, string][]][]
          ).map(([label, icon, pairs]) => (
            <div key={label} className="pair-hints">
              <small>
                {icon} {label}
              </small>
              <div className="chat-suggest lx-chat-suggest">
                {pairs.map(([a, b]) => (
                  <button key={a + b} className="chip-q" onClick={() => setPair([a, b])}>
                    {a} + {b}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      {id === 'map' && (
        <>
          <div className="wmap">
            {dots.map((d, i) => {
              const p = xy[i]
              if (!p) return null
              const g = d.group ? group(d.group) : null
              return (
                <span key={d.word} className={`wdot ${d.mine ? 'wdot--mine' : ''}`} style={{ left: `${p[0]}%`, top: `${p[1]}%`, '--c': g?.color } as React.CSSProperties}>
                  {d.word}
                </span>
              )
            })}
            {!dots.length && <p className="lab-note">Placing words…</p>}
          </div>
          <div className="wkey">
            {GROUPS.map((g) => (
              <span key={g.id} style={{ '--c': g.color } as React.CSSProperties}>
                {g.emoji} {g.label}
              </span>
            ))}
          </div>
          {placed.length > 0 && (
            <p className="lab-note">
              {placed
                .map((p) => `${p.bet === p.real ? '✅' : '❌'} ${p.word} → ${group(p.real).label}`)
                .join('   ')}
            </p>
          )}
          {placed.length < 5 && (
            <div className="drop">
              <input className="lab-input" value={newWord} onChange={(e) => setNewWord(e.target.value.slice(0, 20))} placeholder="Your word, like “tiger” or “burger”" aria-label="Your word" />
              {newWord.trim() && (
                <>
                  <small>Where will it land?</small>
                  <div className="options options--row3 options--4">
                    {GROUPS.map((g) => (
                      <button key={g.id} className={`option ${bet === g.id ? 'chosen' : ''}`} onClick={() => setBet(g.id)}>
                        {g.emoji}
                        <span>{g.label}</span>
                      </button>
                    ))}
                  </div>
                  <button className="btn btn--primary btn--xl" disabled={!bet || busy} onClick={drop}>
                    📍 Drop it on the map
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}

      {id === 'math' && (
        <>
          <div className="puzzles">
            {PUZZLES.map((p) => (
              <button key={p.join()} className={`chip-q ${puzzle.join() === p.join() ? 'chip-q--on' : ''}`} onClick={() => setPuzzle(p)}>
                {p[0]} − {p[1]} + {p[2]}
                {solved.includes(p.join(',')) ? ' ✓' : ''}
              </button>
            ))}
          </div>
          <div className="eq">
            <input className="lab-input" value={puzzle[0]} onChange={(e) => setPuzzle([e.target.value.toLowerCase().slice(0, 20), puzzle[1], puzzle[2]])} aria-label="Start word" />
            <b>−</b>
            <input className="lab-input" value={puzzle[1]} onChange={(e) => setPuzzle([puzzle[0], e.target.value.toLowerCase().slice(0, 20), puzzle[2]])} aria-label="Take away" />
            <b>+</b>
            <input className="lab-input" value={puzzle[2]} onChange={(e) => setPuzzle([puzzle[0], puzzle[1], e.target.value.toLowerCase().slice(0, 20)])} aria-label="Add" />
          </div>
          <button className="btn btn--gold btn--xl" disabled={busy || puzzle.some((w) => !w.trim())} onClick={() => solve(puzzle)}>
            🧮 Do the maths
          </button>
          {answer && answer.q === puzzle.join(',') && (
            <div className="eq-answer">
              <small>
                {puzzle[0]} − {puzzle[1]} + {puzzle[2]} lands closest to
              </small>
              <strong>{answer.top[0].word}</strong>
              <p>
                then {answer.top[1].word} ({Math.round(answer.top[1].score * 100)}%), {answer.top[2].word} ({Math.round(answer.top[2].score * 100)}%)
              </p>
            </div>
          )}
        </>
      )}

      {id === 'search' && (
        <>
          <form
            className="rule-own"
            onSubmit={(e) => {
              e.preventDefault()
              search()
            }}
          >
            <input className="lab-input" value={query} onChange={(e) => setQuery(e.target.value.slice(0, 60))} placeholder="Breakfast on a lazy Sunday morning…" aria-label="Search" />
            <button className="btn btn--gold" disabled={!query.trim() || busy}>
              🔍
            </button>
          </form>
          <div className="chat-suggest lx-chat-suggest">
            {['breakfast on a lazy Sunday morning', 'a sweet treat for a party', 'a light and healthy lunch'].map((q) => (
              <button key={q} className="chip-q" onClick={() => setQuery(q)}>
                {q}
              </button>
            ))}
          </div>
          <div className="search-cols">
            <div className="search-col">
              <small>🔤 Word search</small>
              {results ? (
                results.keyword.length ? (
                  results.keyword.map((i) => (
                    <p key={i}>
                      {ITEMS[i].emoji} {ITEMS[i].text}
                    </p>
                  ))
                ) : (
                  <p className="search-none">No results 😶</p>
                )
              ) : (
                <p className="search-none">…</p>
              )}
            </div>
            <div className="search-col search-col--meaning">
              <small>🧠 Meaning search</small>
              {results ? (
                results.meaning.slice(0, 3).map((r, k) => (
                  <p key={r.i} className={k === 0 ? 'search-top' : ''}>
                    {ITEMS[r.i].emoji} {ITEMS[r.i].text} <em>{Math.round(r.score * 100)}%</em>
                  </p>
                ))
              ) : (
                <p className="search-none">…</p>
              )}
            </div>
          </div>
          <div className="menu-list">
            {ITEMS.map((it) => (
              <span key={it.text}>
                {it.emoji} {it.text}
              </span>
            ))}
          </div>
        </>
      )}

      {id === 'learned' && (
        <>
          <Learned term="Embedding">A list of numbers that holds the meaning of a word or sentence. Similar meanings get similar numbers, so the AI can measure how close two ideas are.</Learned>
          <Learned term="Semantic search">Searching by meaning instead of matching letters. It powers modern search, music suggestions and RAG apps that answer from your own documents.</Learned>
        </>
      )}
    </LabShell>
  )
}

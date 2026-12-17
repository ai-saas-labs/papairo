import { useMemo, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { LiveGate } from '../LiveGate'
import { Chat, Compare, Learned, Reads, reply, liveErrorText, type Line } from '../kit'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'pick', chapter: 0 },
  { id: 'ask1', chapter: 0 },
  { id: 'cut', chapter: 1 },
  { id: 'search', chapter: 1 },
  { id: 'ask2', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const LETTER = `Dear parents, our class is going on a trip to the City Science Museum on Friday 12 March.

The bus leaves the school gate at 8:15 in the morning. It comes back to school at 4:00 in the afternoon.

The trip costs $15 for each student. Please pay at the school office by Monday 8 March.

Please bring a packed lunch, a water bottle and a raincoat. Students must wear school uniform.

Phones stay in bags during the visit. Mrs Rao will lead the trip. Call her on 555-0142 with any questions.`

const LETTER_QS = ['How much does the trip cost?', 'What time does the bus leave?', 'What should I bring?', 'Can my dog come on the trip?']

const STOP = new Set('a an the is are was were be to of and or in on at for by with what when where who how why do does did can could should would will i my me you your it its this that there their our we us please any from about'.split(' '))

const stem = (w: string) => {
  const v = w.length > 3 ? w.replace(/s$/, '') : w
  return v.length > 5 ? v.replace(/(ing|ed)$/, '') : v
}
const words = (t: string) => [...new Set(t.toLowerCase().match(/[a-z0-9$:]+/g)?.filter((w) => !STOP.has(w) && w.length > 1).map(stem) ?? [])]

/** Cuts text into small pieces of one or two sentences, the way a RAG app does. */
function cut(text: string): string[] {
  const out: string[] = []
  for (const para of text.split(/\n\s*\n/)) {
    const sents = para.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? []
    for (let i = 0; i < sents.length; i += 2) {
      const piece = sents.slice(i, i + 2).join(' ').trim()
      if (piece) out.push(piece)
    }
  }
  return out.slice(0, 20)
}

/** Scores each piece by how many of the question's important words it shares. Simple, but real search. */
function search(pieces: string[], q: string) {
  const qw = words(q)
  return pieces.map((p, i) => {
    const pw = new Set(words(p))
    const hits = qw.filter((w) => pw.has(w))
    return { i, score: hits.length, hits }
  })
}

type Turn = { role: 'user' | 'assistant'; text: string; used?: number[] }

export function NotesLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [source, setSource] = useState<'letter' | 'own' | null>(null)
  const [ownText, setOwnText] = useState('')
  const [pieces, setPieces] = useState<string[] | null>(null)
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState('')
  const [c1, setC1] = useState<Turn[]>([])
  const [c2, setC2] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const notes = source === 'own' ? ownText : LETTER
  const qs = source === 'letter' ? LETTER_QS : []
  const ranked = useMemo(() => (pieces && searched ? search(pieces, searched) : null), [pieces, searched])
  const lastUsed = [...c2].reverse().find((t) => t.used)?.used ?? []

  const askPlain = async (text: string) => {
    const t: Turn[] = [...c1, { role: 'user', text }]
    setC1(t)
    setBusy(true)
    setError('')
    try {
      setC1([...t, { role: 'assistant', text: await reply('Keep answers short: two sentences at most.', [{ role: 'user', text }], 250) }])
    } catch (e) {
      setError(liveErrorText(e))
      setC1(c1)
    }
    setBusy(false)
  }

  const askNotes = async (text: string) => {
    if (!pieces) return
    const top = search(pieces, text)
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map((r) => r.i)
    const found = top.map((i) => `[${i + 1}] ${pieces[i]}`).join('\n')
    const system = `Answer the question using ONLY the notes below. After each fact, write the number of the piece you used, in square brackets. If the notes do not say, answer: "My notes don't say." Keep it to two sentences.\n\nNotes:\n${found || '(no matching pieces found)'}`
    const t: Turn[] = [...c2, { role: 'user', text }]
    setC2(t)
    setBusy(true)
    setError('')
    try {
      const out = await reply(system, [{ role: 'user', text }], 250)
      const cited = [...out.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1).filter((i) => top.includes(i))
      setC2([...t, { role: 'assistant', text: out, used: cited.length ? [...new Set(cited)] : /don.t say/i.test(out) ? [] : top }])
    } catch (e) {
      setError(liveErrorText(e))
      setC2(c2)
    }
    setBusy(false)
  }

  const lines = (t: Turn[]): Line[] =>
    t.map((x) => ({
      role: x.role === 'user' ? 'user' : 'bot',
      text: x.text,
      extra: x.used ? <small className="cited">{x.used.length ? `📌 From piece ${x.used.map((i) => i + 1).join(' and ')} of your notes` : '📌 Not in your notes'}</small> : undefined,
    }))
  const userCount = (t: Turn[]) => t.filter((x) => x.role === 'user').length

  const firstQ = c1.find((t) => t.role === 'user')?.text
  const before = firstQ ? c1[c1.findIndex((t) => t.role === 'user' && t.text === firstQ) + 1]?.text : undefined
  const ai = firstQ ? c2.findIndex((t) => t.role === 'user' && t.text === firstQ) : -1
  const after = ai >= 0 ? c2[ai + 1]?.text : undefined

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'pick') {
    pose = 'excited'
    say = 'You will make a live AI answer from notes it has never seen. Pick the notes.'
    task = 'Pick some notes'
    ready = source === 'letter' || (source === 'own' && ownText.trim().length > 80)
    win = 'Got them. The AI has never seen these notes.'
  } else if (id === 'ask1') {
    pose = c1.length ? 'oops' : 'investigating'
    say = 'Ask the AI about your notes, before you build anything.'
    task = 'Ask a question about the notes'
    ready = userCount(c1) >= 1 && !busy
    win = 'It can’t know! Your notes were never sent to it. It either guesses or says it doesn’t know.'
    winIcon = '🤷'
  } else if (id === 'cut') {
    pose = 'building'
    say = 'Step one of the fix: cut the notes into small pieces, so we can send only the useful ones.'
    task = 'Cut the notes into pieces'
    ready = !!pieces
    win = `${pieces?.length} pieces. Each one is small enough to send to the AI.`
    winIcon = '✂️'
  } else if (id === 'search') {
    pose = 'investigating'
    say = 'Step two: a search. Type a question and see which pieces match it best.'
    task = 'Search for a question'
    ready = !!searched
    win = 'The search finds pieces that share important words with the question. Only those go to the AI.'
    winIcon = '🔎'
  } else if (id === 'ask2') {
    pose = c2.length ? 'proud' : 'curious'
    say = 'Now your app sends the best pieces along with each question. Ask again.'
    task = firstQ ? `Ask “${firstQ}” again, then one more` : 'Ask 2 questions'
    ready = userCount(c2) >= 2 && !busy
    win = 'It answers from your notes and points to the exact piece. And when the notes don’t say, it tells you instead of guessing.'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you built has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Cut your notes into ${pieces?.length ?? 0} pieces`, 'Built a search that picks the best pieces for each question', `Asked ${userCount(c2)} questions answered from your own notes`])
  }

  const notesCard = (highlight: number[] = []) =>
    pieces ? (
      <ol className="pieces">
        {pieces.map((p, i) => {
          const r = ranked?.[i]
          const top = id === 'search' && ranked && r && r.score > 0 && ranked.filter((x) => x.score > r.score).length < 2
          return (
            <li key={i} className={`piece ${top || highlight.includes(i) ? 'piece--hit' : ''}`} style={{ animationDelay: `${i * 0.06}s` }}>
              <b>{i + 1}</b>
              <span>{p}</span>
              {id === 'search' && r && <em>{r.score ? `${r.score} match${r.score === 1 ? '' : 'es'}: ${r.hits.join(', ')}` : 'no match'}</em>}
            </li>
          )
        })}
      </ol>
    ) : (
      <div className="doc">
        <small>📄 {source === 'own' ? 'Your notes' : 'School trip letter'}</small>
        <p>{notes}</p>
      </div>
    )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'pick' && (
        <>
          <div className="options options--3">
            <button className={`option ${source === 'letter' ? 'chosen' : ''}`} onClick={() => setSource('letter')}>
              <span className="option-emoji">🏫</span>
              <span>A school trip letter</span>
            </button>
            <button className={`option ${source === 'own' ? 'chosen' : ''}`} onClick={() => setSource('own')}>
              <span className="option-emoji">📝</span>
              <span>Paste my own notes</span>
            </button>
          </div>
          {source === 'letter' && notesCard()}
          {source === 'own' && <textarea className="lab-input" rows={8} value={ownText} onChange={(e) => setOwnText(e.target.value.slice(0, 4000))} placeholder="Paste a class handout, a recipe, a menu, house rules… (at least a few sentences)" aria-label="Your notes" />}
        </>
      )}

      {id === 'ask1' && (
        <LiveGate what="Here a real AI answers your question.">
          {notesCard()}
          <Chat name="AI" emoji="⚪" lines={lines(c1)} busy={busy} error={error} onSend={askPlain} suggestions={c1.length ? [] : qs.slice(0, 3)} placeholder="Ask about the notes…" />
          <Reads title="What the AI was sent" text={firstQ ?? ''} empty="Nothing yet." />
        </LiveGate>
      )}

      {id === 'cut' && (
        <>
          {!pieces && (
            <button className="btn btn--gold btn--xl" onClick={() => setPieces(cut(notes))}>
              ✂️ Cut into pieces
            </button>
          )}
          {notesCard()}
        </>
      )}

      {id === 'search' && (
        <>
          <form
            className="rule-own"
            onSubmit={(e) => {
              e.preventDefault()
              setSearched(query.trim())
            }}
          >
            <input className="lab-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={qs[0] ?? 'Type a question…'} aria-label="Search question" />
            <button className="btn btn--gold" disabled={!query.trim()}>
              Search
            </button>
          </form>
          {qs.length > 0 && !searched && (
            <div className="lx-chat-suggest">
              {qs.slice(0, 3).map((q) => (
                <button
                  key={q}
                  className="chip-q"
                  onClick={() => {
                    setQuery(q)
                    setSearched(q)
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          {notesCard()}
        </>
      )}

      {id === 'ask2' && (
        <LiveGate what="Here a real AI answers from your notes.">
          <Chat name="AI + your notes" emoji="📚" lines={lines(c2)} busy={busy} error={error} onSend={askNotes} suggestions={qs.filter((q) => !c2.some((t) => t.text === q)).slice(0, 4)} placeholder="Ask about the notes…" />
          {firstQ && before && after && <Compare q={firstQ} before={before} after={after} />}
          {notesCard(lastUsed)}
        </LiveGate>
      )}

      {id === 'learned' && (
        <Learned term="RAG: look it up, then answer">
          Cut your documents into pieces, search for the pieces that match a question, and send only those to the AI. That is how “chat with your files” apps work.
        </Learned>
      )}
    </LabShell>
  )
}

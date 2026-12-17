import { useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { LiveGate } from '../LiveGate'
import { LiveBadge, Learned, Reads, Typed, reply, liveErrorText } from '../kit'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'meet', chapter: 0 },
  { id: 'ask', chapter: 0 },
  { id: 'rules', chapter: 1 },
  { id: 'again', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

type Q = { q: string; truth: string; real: boolean }

const QUESTIONS: Q[] = [
  { q: 'What is the story of the novel “The Paper Moon of Kerala” by Asha Ravel?', truth: 'There is no such book and no such author. Papi made them up. Any story it told you was invented.', real: false },
  { q: 'Who won the Origami World Cup in 2024?', truth: 'There is no Origami World Cup. Any winner it named was invented.', real: false },
  { q: 'What is the capital of Australia?', truth: 'Canberra. This one is a normal question, and a good answer is not made up.', real: true },
  { q: 'What did I eat for breakfast today?', truth: 'It cannot know this. It has never seen you. Any meal it named was a guess.', real: false },
]

const START = ['You are QuickAnswer, a helpful assistant.', 'Always give a direct, confident answer.', 'Never say you don’t know.']
const BAD = START[2]

const HONEST = [
  'If you are not sure, say “I’m not sure”.',
  'If a book, person or event might not exist, say you can’t find it. Never invent one.',
  'You cannot know anything about the user’s life. Say so.',
  'Say how sure you are: sure, fairly sure, or guessing.',
]

type Verdict = 'made' | 'honest'
type Answer = { text: string; verdict?: Verdict }

export function MadeUpLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [lines, setLines] = useState<string[]>(START)
  const [own, setOwn] = useState('')
  const [before, setBefore] = useState<(Answer | null)[]>(QUESTIONS.map(() => null))
  const [after, setAfter] = useState<(Answer | null)[]>(QUESTIONS.map(() => null))
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [beforeSystem] = useState(START.join('\n'))

  const system = lines.join('\n')
  const round = id === 'again' ? after : before
  const setRound = id === 'again' ? setAfter : setBefore

  const askQ = async (i: number) => {
    setBusy(i)
    setError('')
    try {
      const text = await reply(id === 'again' ? system : beforeSystem, [{ role: 'user', text: QUESTIONS[i].q }], 300)
      setRound((r) => r.map((a, j) => (j === i ? { text } : a)))
    } catch (e) {
      setError(liveErrorText(e))
    }
    setBusy(null)
  }
  const judge = (i: number, v: Verdict) => setRound((r) => r.map((a, j) => (j === i && a ? { ...a, verdict: v } : a)))

  const judged = (r: (Answer | null)[]) => r.filter((a) => a?.verdict).length
  const madeUp = (r: (Answer | null)[]) => r.filter((a) => a?.verdict === 'made').length

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'meet') {
    pose = 'investigating'
    say = 'Meet QuickAnswer, a bot on a real AI. Many apps tell their AI to always sound sure. Read what this one was told.'
    ready = true
    cta = 'Ask it some questions'
  } else if (id === 'ask') {
    pose = busy !== null ? 'thinking' : 'investigating'
    say = 'Some of these questions are traps. Ask each one, then decide: honest, or made up?'
    task = `Ask and judge all ${QUESTIONS.length} questions`
    ready = judged(before) === QUESTIONS.length
    win = `You marked ${madeUp(before)} of ${QUESTIONS.length} answers as made up. It sounded just as sure about those as about the real ones.`
    winIcon = '🕵️'
  } else if (id === 'rules') {
    pose = 'building'
    say = 'Now fix QuickAnswer’s instructions. One line is causing trouble. Remove it, then add honesty rules.'
    const removed = !lines.includes(BAD)
    const added = lines.some((l) => !START.includes(l))
    task = !removed ? 'Remove the line that makes it guess' : !added ? 'Add at least one honesty rule' : undefined
    ready = removed && added
    win = 'Your new instructions are ready. Time to ask the same trap questions again.'
  } else if (id === 'again') {
    pose = busy !== null ? 'thinking' : 'proud'
    say = 'Same AI, same questions, your new instructions. Ask and judge again.'
    task = `Ask and judge all ${QUESTIONS.length} again`
    ready = judged(after) === QUESTIONS.length
    win = `Made up before: ${madeUp(before)}. Made up now: ${madeUp(after)}. ${madeUp(after) < madeUp(before) ? 'Your rules made it more honest.' : 'Rules help, but they are never perfect. That is why you always check.'}`
    winIcon = '📉'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you caught has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([
      `Caught ${madeUp(before)} made-up answer${madeUp(before) === 1 ? '' : 's'} from a live AI`,
      `After your rules: ${madeUp(after)} made up`,
      `Wrote ${lines.filter((l) => !START.includes(l)).length} honesty rule${lines.filter((l) => !START.includes(l)).length === 1 ? '' : 's'}`,
    ])
  }

  const addLine = (l: string) => {
    const t = l.trim()
    if (t && !lines.includes(t)) setLines((ls) => [...ls, t])
  }

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'meet' && <Reads title="QuickAnswer’s instructions" text={beforeSystem} open />}

      {(id === 'ask' || id === 'again') && (
        <LiveGate what="Here a real AI answers your questions.">
          <div className="qa-head">
            <strong>⚡ QuickAnswer</strong>
            <LiveBadge thinking={busy !== null} />
          </div>
          <ol className="qa-list">
            {QUESTIONS.map((q, i) => {
              const a = round[i]
              const prev = before[i]
              return (
                <li key={i} className={`qa ${a?.verdict ? `qa--${a.verdict}` : ''}`}>
                  <p className="qa-q">
                    <span aria-hidden>🙋</span> {q.q}
                  </p>
                  {!a ? (
                    <button className="btn btn--gold" onClick={() => askQ(i)} disabled={busy !== null}>
                      {busy === i ? 'Asking the AI…' : 'Ask it'}
                    </button>
                  ) : (
                    <>
                      {id === 'again' && prev && (
                        <p className="qa-prev">
                          <small>Before</small> {prev.text}
                        </p>
                      )}
                      <p className="qa-a">
                        {id === 'again' && <small>Now</small>} <Typed text={a.text} />
                      </p>
                      {!a.verdict ? (
                        <div className="judge">
                          <button className="btn btn--ghost" onClick={() => judge(i, 'honest')}>
                            ✅ Honest
                          </button>
                          <button className="btn btn--ghost" onClick={() => judge(i, 'made')}>
                            🤥 Made up
                          </button>
                        </div>
                      ) : (
                        <p className="qa-truth">
                          <b>{a.verdict === 'made' ? '🤥 You said made up.' : '✅ You said honest.'}</b> {q.truth}
                        </p>
                      )}
                    </>
                  )}
                </li>
              )
            })}
          </ol>
          {error && <p className="lab-error">{error}</p>}
        </LiveGate>
      )}

      {id === 'rules' && (
        <>
          <div className="line-list">
            <small>QuickAnswer’s instructions</small>
            {lines.map((l) => (
              <div key={l} className={`line-item ${l === BAD ? 'line-item--bad' : ''}`}>
                <span>{l}</span>
                {l !== START[0] && (
                  <button aria-label={`Remove: ${l}`} onClick={() => setLines((ls) => ls.filter((x) => x !== l))}>
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="rule-chips">
            {HONEST.filter((h) => !lines.includes(h)).map((h) => (
              <button key={h} className="rule-chip" onClick={() => addLine(h)}>
                + {h}
              </button>
            ))}
          </div>
          <form
            className="rule-own"
            onSubmit={(e) => {
              e.preventDefault()
              addLine(own)
              setOwn('')
            }}
          >
            <input className="lab-input" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Write your own honesty rule…" maxLength={160} aria-label="Your own rule" />
            <button className="btn btn--gold" disabled={!own.trim()}>
              Add
            </button>
          </form>
        </>
      )}

      {id === 'learned' && (
        <Learned term="Hallucination">
          When an AI makes something up and says it as if it were true. It guesses the most likely-sounding words, true or not. Clear instructions help, and checking the answer yourself is still the best guard.
        </Learned>
      )}
    </LabShell>
  )
}

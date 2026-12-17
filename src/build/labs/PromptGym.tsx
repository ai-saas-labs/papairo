import { useEffect, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, NameIt, Pick, useSteps } from '../LabShell'
import { UnderTheHood } from '../LabFrame'
import { LiveGate } from '../LiveGate'
import { ask, liveErrorText, textOf } from '../live'
import type { LabProps } from './types'

const CHAPTERS = ['Meet the grader', 'Say exactly what you want', 'Show an example', 'Give it a role']
const STEPS = [
  { id: 'intro', chapter: 0 },
  { id: 'predict', chapter: 0 },
  { id: 'run1', chapter: 0 },
  { id: 'tests', chapter: 0 },
  { id: 'fix1', chapter: 1 },
  { id: 'specific', chapter: 1 },
  { id: 'job2', chapter: 2 },
  { id: 'fewshot', chapter: 2 },
  { id: 'job3', chapter: 3 },
  { id: 'role', chapter: 3 },
] as const

type Check = { label: string; pass: boolean }
type Test = { input: string; expect: unknown }
type Job = {
  title: string
  /** The everyday job, in one line. */
  job: string
  starter: string
  tests: Test[]
  grade: (out: string, t: Test) => Check[]
  /** Lines the learner can tap to add to the prompt. They can also type anything. */
  blocks: string[]
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean)
const sentences = (s: string) => s.split(/[.!?]+(\s|$)/).filter((x) => x && x.trim().length > 1).length
const stripFence = (s: string) => s.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')

const JOBS: Job[] = [
  {
    title: 'Sort the reviews',
    job: 'Read a review and tell the shop app if it is positive, negative or mixed. The app only understands those three words.',
    starter: 'What do you think about this review?',
    tests: [
      { input: 'The paper cranes arrived crushed and support never replied.', expect: 'negative' },
      { input: 'Best origami kit I have ever bought, my kids loved it!', expect: 'positive' },
      { input: 'Lovely colours, but half the sheets were torn.', expect: 'mixed' },
    ],
    grade: (out, t) => {
      const w = out.trim().toLowerCase().replace(/[.!"'*`]/g, '')
      return [
        { label: 'Answers with one word', pass: words(w).length === 1 },
        { label: 'Uses positive, negative or mixed', pass: ['positive', 'negative', 'mixed'].includes(w) },
        { label: `Gets it right (${t.expect})`, pass: w === t.expect },
      ]
    },
    blocks: ['Reply with one word only.', 'Use only: positive, negative or mixed.', 'Use mixed when a review has good and bad parts.', 'No other words, no full stop.'],
  },
  {
    title: 'Fill the booking form',
    job: 'Read a chatty booking message and fill the booking form. The form needs JSON with two fields: name, and date as YYYY-MM-DD.',
    starter: 'Find the name and the date in this message.',
    tests: [
      { input: 'Hi! This is Meera, can we book the folding workshop on 14 March 2027?', expect: { name: 'Meera', date: '2027-03-14' } },
      { input: 'Ravi here. Is Saturday 2 January 2027 still free for the café?', expect: { name: 'Ravi', date: '2027-01-02' } },
      { input: 'Booking for Ana Lopez please, 30th of June 2027. Thanks!', expect: { name: 'Ana Lopez', date: '2027-06-30' } },
    ],
    grade: (out, t) => {
      const e = t.expect as { name: string; date: string }
      let v: Record<string, unknown> | null = null
      try {
        const parsed = JSON.parse(stripFence(out))
        v = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
      } catch {
        v = null
      }
      const keys = v ? Object.keys(v).sort().join(',') : ''
      return [
        { label: 'Is JSON and nothing else', pass: v !== null },
        { label: 'Has exactly “name” and “date”', pass: keys === 'date,name' },
        { label: `Name is ${e.name}`, pass: String(v?.name ?? '').trim().toLowerCase() === e.name.toLowerCase() },
        { label: `Date is ${e.date}`, pass: v?.date === e.date },
      ]
    },
    blocks: ['Reply with only JSON, and no other text.', 'Use exactly two fields: name and date.', 'Write the date as YYYY-MM-DD.', 'Example: {"name": "Sam", "date": "2027-05-01"}'],
  },
  {
    title: 'Explain it to a 7-year-old',
    job: 'Answer questions in the kids’ corner. A 7-year-old must understand: at most 2 short sentences, under 35 words, and no grown-up jargon.',
    starter: 'Answer the question.',
    tests: [
      { input: 'What is a neural network?', expect: null },
      { input: 'What is a large language model?', expect: null },
      { input: 'What is training data?', expect: null },
    ],
    grade: (out) => {
      const jargon = ['algorithm', 'parameter', 'vector', 'statistic', 'probabilit', 'transformer', 'architecture', 'computation', 'dataset', 'optimiz', 'neuron']
      const used = jargon.filter((j) => out.toLowerCase().includes(j))
      const n = words(out).length
      return [
        { label: 'At most 2 sentences', pass: sentences(out) <= 2 },
        { label: `Under 35 words (${n})`, pass: n < 35 },
        { label: used.length ? `No jargon (found “${used[0]}”)` : 'No jargon', pass: used.length === 0 },
      ]
    },
    blocks: ['You explain things to a 7-year-old.', 'Use at most 2 short sentences, under 30 words.', 'Compare it to toys, games or school.', 'Never use technical words.'],
  },
]

type Result = { output: string; checks: Check[] } | { error: string }
const passed = (r: Result) => 'checks' in r && r.checks.every((c) => c.pass)
type Guess = 'yes' | 'no' | 'unsure'

/** Which job each step works on, if any. */
const JOB_OF: Partial<Record<(typeof STEPS)[number]['id'], number>> = { run1: 0, fix1: 0, job2: 1, job3: 2 }

export function PromptGym({ lab, onExit, onFinish }: LabProps) {
  const { id, step, at, of, next, last } = useSteps(lab.id, STEPS)
  const [prompts, setPrompts] = useState(JOBS.map((j) => j.starter))
  const [results, setResults] = useState<(Result[] | null)[]>(JOBS.map(() => null))
  const [runs, setRuns] = useState(JOBS.map(() => 0))
  const [running, setRunning] = useState(false)
  const [guess, setGuess] = useState<Guess | null>(null)
  const [firstFail, setFirstFail] = useState<Result[] | null>(null)

  const j = JOB_OF[id]
  const job = j === undefined ? null : JOBS[j]
  const res = j === undefined ? null : results[j]
  const passCount = res?.filter(passed).length ?? 0
  const allPass = !!res && res.length > 0 && passCount === res.length
  const errored = !!res && res.some((r) => 'error' in r)

  // The fixing step starts from a clean slate: the failing run stays visible, but must be beaten.
  useEffect(() => {
    if (id === 'fix1') setResults((rs) => rs.map((r, i) => (i === 0 ? null : r)))
  }, [id])

  const run = async () => {
    if (j === undefined || !job) return
    setRunning(true)
    setResults((rs) => rs.map((r, i) => (i === j ? null : r)))
    setRuns((n) => n.map((x, i) => (i === j ? x + 1 : x)))
    const out = await Promise.all(
      job.tests.map(async (t): Promise<Result> => {
        try {
          const r = await ask({ system: prompts[j], messages: [{ role: 'user', content: t.input }], maxTokens: 200 })
          const output = textOf(r)
          return { output, checks: job.grade(output, t) }
        } catch (e) {
          return { error: liveErrorText(e) }
        }
      }),
    )
    setResults((rs) => rs.map((r, i) => (i === j ? out : r)))
    if (id === 'run1') setFirstFail(out)
    setRunning(false)
  }

  const setPrompt = (text: string) => j !== undefined && setPrompts((p) => p.map((x, i) => (i === j ? text : x)))
  const addBlock = (b: string) => {
    if (j === undefined) return
    const cur = prompts[j].trim()
    setPrompt(cur ? `${cur}\n${b}` : b)
  }

  // ---------- What Papi says, the one task, and when the step is done ----------
  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let oops: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined
  const tries = j === undefined ? 0 : runs[j]
  const n = job?.tests.length ?? 3

  if (id === 'intro') {
    pose = 'excited'
    say = 'My paper shop got an AI helper! It reads every review, so my shop app can sort them.'
    ready = true
    cta = 'Meet the helper'
  } else if (id === 'predict') {
    pose = 'thinking'
    say = 'Here is how I asked it. The app needs exactly one word back. Will it get one?'
    task = 'Make a guess'
    ready = guess !== null
    win = 'Let’s find out. A grader will check every answer with plain code.'
    winIcon = '🔮'
  } else if (id === 'run1') {
    const fails = res ? res.filter((r) => !passed(r)).length : 0
    ready = !!res && !running && !errored
    pose = running ? 'thinking' : !res ? 'curious' : fails ? 'oops' : 'proud'
    say = running
      ? `Sending my prompt with each of the ${n} reviews to a real AI model…`
      : !res
        ? `Here are ${n} real reviews, and the right answer for each. Let’s run my prompt on all of them.`
        : fails
          ? `${fails} of ${n} failed${guess === 'no' ? ', just like you guessed' : ''}. The AI wrote whole sentences. My app can’t read those!`
          : 'They all passed! The AI guessed well this time. Let’s see how to make that reliable.'
    task = 'Run the grader'
    win = fails ? 'The AI was not wrong about the reviews. It just didn’t know you needed one word, because nobody said so.' : 'Lucky! A vague prompt can pass today and fail tomorrow. Next, you’ll make it pass on purpose.'
    winIcon = fails ? '💡' : '🍀'
  } else if (id === 'tests') {
    pose = 'learning'
    say = 'What you just ran has a name.'
    ready = true
  } else if (id === 'fix1' || id === 'job2' || id === 'job3') {
    ready = allPass && !running
    pose = running ? 'thinking' : ready ? 'proud' : res ? (passCount > 0 ? 'learning' : 'oops') : 'building'
    const intro =
      id === 'fix1'
        ? 'Now fix my prompt. Say exactly what the answer should look like.'
        : id === 'job2'
          ? 'New job! Bookings come in as chatty messages, and my booking form needs neat JSON.'
          : 'Last job! Kids ask me questions, and my answers must be short and simple.'
    say = running ? 'Running every test…' : ready ? `All ${n} pass${tries > 1 ? ` after ${tries} runs` : ''}! The grader is plain code, so it can’t be sweet-talked. Your prompt earned it.` : intro
    task = tries === 0 && id !== 'fix1' ? 'Run my prompt first and see how it fails' : `Edit the prompt until all ${n} tests pass`
    if (res && !ready && !running)
      oops = errored
        ? 'The live model didn’t answer. Try running again.'
        : passCount > 0
          ? `${passCount} of ${n} pass. Read the red ✗ lines: what did the AI do that you didn’t want? Say that in the prompt.`
          : tries <= 1 && id !== 'fix1'
            ? 'Failed, as expected. Tap the building blocks below, or write your own, then run again.'
            : 'Still failing. Be more exact about what you want back. The building blocks below can help.'
    win =
      id === 'fix1'
        ? 'You told the AI exactly what to output, and defined the tricky case. Same AI, much better answers.'
        : id === 'job2'
          ? 'Your prompt now spells out the exact shape, so the form can read every answer.'
          : 'A role plus clear limits turned grown-up answers into kid-sized ones.'
  } else if (id === 'specific') {
    pose = 'proud'
    say = 'You did something experts get paid for.'
    ready = true
  } else if (id === 'fewshot') {
    pose = 'learning'
    say = 'The “Example:” building block is a trick with its own name.'
    ready = true
  } else if (id === 'role') {
    pose = 'level-up'
    say = 'And the box you have been typing in all along has a name too.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([
      ...JOBS.map((jb, i) => `Fixed “${jb.title}” in ${runs[i]} run${runs[i] === 1 ? '' : 's'}`),
      `Every prompt passed ${JOBS.reduce((s, jb) => s + jb.tests.length, 0)} tests checked by code`,
    ])
  }

  const blocksUsed = (b: string) => j !== undefined && prompts[j].includes(b)
  const editable = id === 'fix1' || id === 'job2' || id === 'job3'

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} oops={oops} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'intro' && (
        <div className="gym-intro">
          {JOBS[0].tests.map((t, i) => (
            <div key={i} className="gym-review" style={{ animationDelay: `${0.15 + i * 0.15}s` }}>
              <span aria-hidden>{'⭐'.repeat([1, 5, 3][i])}</span>
              <p>“{t.input}”</p>
            </div>
          ))}
          <div className="gym-app" style={{ animationDelay: '0.65s' }}>
            <span aria-hidden>📱</span>
            <p>
              <strong>Shop app</strong> understands only: <code>positive</code> <code>negative</code> <code>mixed</code>
            </p>
          </div>
        </div>
      )}

      {id === 'predict' && (
        <>
          <PromptCard text={JOBS[0].starter} />
          <Pick<Guess>
            stack
            options={[
              { id: 'yes', emoji: '👍', label: 'Yes, one word' },
              { id: 'no', emoji: '👎', label: 'No, more than that' },
              { id: 'unsure', emoji: '🤷', label: 'Not sure' },
            ]}
            value={guess}
            onPick={setGuess}
          />
        </>
      )}

      {(id === 'run1' || editable) && job && j !== undefined && (
        <>
          {id !== 'run1' && id !== 'fix1' && (
            <div className="brief">
              <strong>The job</strong>
              <p>{job.job}</p>
            </div>
          )}
          <LiveGate what="The grader sends your prompt to a real AI model, then checks each answer with code.">
            {id === 'run1' ? (
              <PromptCard text={prompts[0]} />
            ) : (
              <>
                <label className="prompt-edit">
                  <span>Your prompt</span>
                  <textarea className="lab-input" rows={Math.max(4, prompts[j].split('\n').length + 1)} value={prompts[j]} onChange={(e) => setPrompt(e.target.value)} disabled={running || ready} />
                </label>
                {!ready && (tries > 0 || id === 'fix1') && (
                  <div className="gym-blocks">
                    <small>Building blocks · tap to add, or type your own</small>
                    <div className="chips">
                      {job.blocks.map((b) => (
                        <button key={b} className={`chip chip--sm ${blocksUsed(b) ? 'used' : ''}`} disabled={running || blocksUsed(b)} onClick={() => addBlock(b)}>
                          + {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            {!ready && (
              <button className="btn btn--gold btn--xl" onClick={run} disabled={running || !prompts[j].trim() || (id === 'run1' && !!res && !errored)}>
                {running ? 'Running…' : tries === 0 ? '▶️ Run the grader' : '▶️ Run again'}
              </button>
            )}
            <Tests tests={job.tests} results={res} running={running} />
            {id === 'fix1' && !res && firstFail && <p className="lab-note">Last time, {firstFail.filter(passed).length} of 3 passed. Can you get all 3?</p>}
            <UnderTheHood title="What exactly is sent?">
              <p>For each test, one request like this goes to the model. Nothing else is added.</p>
              <pre className="code">{JSON.stringify({ system: prompts[j], messages: [{ role: 'user', content: job.tests[0].input }] }, null, 2)}</pre>
              <p>The checks are ordinary code (word counts, string matching and JSON parsing), the same way real teams test their prompts before shipping.</p>
            </UnderTheHood>
          </LiveGate>
        </>
      )}

      {id === 'tests' && (
        <NameIt emoji="🧪" term="Test cases" did="Real AI teams keep tests like these, and rerun them every time they change a prompt.">
          A few example inputs, each with the answer you want, checked by plain code. They tell you, honestly, if a prompt got better.
        </NameIt>
      )}

      {id === 'specific' && (
        <NameIt emoji="✍️" term="Prompt engineering" did={`You went from a vague question to a prompt that passes all 3 tests in ${runs[0]} run${runs[0] === 1 ? '' : 's'}.`}>
          Telling the AI exactly what you want: the job, the shape of the answer, and how to handle the tricky cases. It is really just asking clearly.
        </NameIt>
      )}

      {id === 'fewshot' && (
        <NameIt emoji="📋" term="Few-shot example" did="One example of the exact shape often beats a paragraph of rules.">
          Showing the AI an example of the answer you want, inside the prompt. It copies the pattern.
        </NameIt>
      )}

      {id === 'role' && (
        <NameIt emoji="🎭" term="System prompt" did="Every chatbot you use has one, written by the people who built it.">
          The instructions that sit above the conversation and shape every answer: who the AI should be, who it is talking to, and the rules it must follow.
        </NameIt>
      )}
    </LabShell>
  )
}

// ---------- Pieces of the screen ----------

function PromptCard({ text }: { text: string }) {
  return (
    <div className="gym-prompt">
      <small>Papi’s prompt</small>
      <p>{text}</p>
    </div>
  )
}

function Tests({ tests, results, running }: { tests: Test[]; results: Result[] | null; running: boolean }) {
  return (
    <ol className="tests">
      {tests.map((t, i) => {
        const r = results?.[i]
        return (
          <li key={i} className={`test ${r ? (passed(r) ? 'test--pass' : 'test--fail') : ''}`}>
            <p className="test-in">
              <small>
                Test {i + 1}
                {r && 'checks' in r ? (passed(r) ? ' ✓' : ' ✗') : ''}
              </small>{' '}
              {t.input}
            </p>
            {running && <p className="dots">●●●</p>}
            {r && 'error' in r && <p className="lab-error">{r.error}</p>}
            {r && 'checks' in r && (
              <>
                <p className="test-out">{r.output || '(empty answer)'}</p>
                <ul className="checks">
                  {r.checks.map((c) => (
                    <li key={c.label} className={c.pass ? 'ok' : 'miss'}>
                      {c.pass ? '✓' : '✗'} {c.label}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}

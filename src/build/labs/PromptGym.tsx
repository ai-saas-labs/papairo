import { useState } from 'react'
import { LabFrame, UnderTheHood, type Coach } from '../LabFrame'
import { LiveGate } from '../LiveGate'
import { ask, liveErrorText, textOf } from '../live'
import type { LabProps } from './types'

type Check = { label: string; pass: boolean }
type Test = { input: string; expect: unknown }
type Challenge = {
  title: string
  brief: string
  starter: string
  tests: Test[]
  grade: (out: string, t: Test) => Check[]
  hint: string
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean)
const sentences = (s: string) => s.split(/[.!?]+(\s|$)/).filter((x) => x && x.trim().length > 1).length
const stripFence = (s: string) => s.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')

const CHALLENGES: Challenge[] = [
  {
    title: 'Sort the reviews',
    brief: 'Papi’s paper shop gets reviews all day. The shop’s software needs exactly one word back: positive, negative or mixed.',
    starter: 'What do you think about this review?',
    tests: [
      { input: 'The paper cranes arrived crushed and support never replied.', expect: 'negative' },
      { input: 'Best origami kit I have ever bought, my kids loved it!', expect: 'positive' },
      { input: 'Lovely colours, but half the sheets were torn.', expect: 'mixed' },
    ],
    grade: (out, t) => {
      const w = out.trim().toLowerCase().replace(/[.!"'*]/g, '')
      return [
        { label: 'Answers with one word', pass: words(w).length === 1 },
        { label: 'Uses positive, negative or mixed', pass: ['positive', 'negative', 'mixed'].includes(w) },
        { label: `Gets it right (${t.expect})`, pass: w === t.expect },
      ]
    },
    hint: 'Say exactly what to output, and define the tricky case: “Reply with one lowercase word: positive, negative or mixed. Use mixed when the review has both good and bad parts. No other words.”',
  },
  {
    title: 'Fill the booking form',
    brief: 'Workshop bookings arrive as chatty messages. The booking form needs JSON with just two fields: name, and date as YYYY-MM-DD.',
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
        v = JSON.parse(stripFence(out))
      } catch {
        v = null
      }
      const keys = v && typeof v === 'object' ? Object.keys(v).sort().join(',') : ''
      return [
        { label: 'Is valid JSON and nothing else', pass: v !== null },
        { label: 'Has exactly “name” and “date”', pass: keys === 'date,name' },
        { label: `Name is ${e.name}`, pass: String(v?.name ?? '').trim().toLowerCase() === e.name.toLowerCase() },
        { label: `Date is ${e.date}`, pass: v?.date === e.date },
      ]
    },
    hint: 'Show the exact shape you want, with an example: “Reply with only JSON, no other text, like {"name": "Sam", "date": "2027-05-01"}. The date must be YYYY-MM-DD.”',
  },
  {
    title: 'Explain it to a 7-year-old',
    brief: 'Papi’s kids’ corner needs answers a 7-year-old understands: at most 2 short sentences, under 35 words, and no grown-up jargon.',
    starter: 'Answer the question.',
    tests: [
      { input: 'What is a neural network?', expect: null },
      { input: 'What is a large language model?', expect: null },
      { input: 'What is training data?', expect: null },
    ],
    grade: (out) => {
      const jargon = ['algorithm', 'parameter', 'vector', 'statistical', 'probabilit', 'transformer', 'architecture', 'computational', 'dataset', 'optimiz']
      const used = jargon.filter((j) => out.toLowerCase().includes(j))
      return [
        { label: 'At most 2 sentences', pass: sentences(out) <= 2 },
        { label: `Under 35 words (${words(out).length})`, pass: words(out).length < 35 },
        { label: used.length ? `No jargon (found “${used[0]}”)` : 'No jargon', pass: used.length === 0 },
      ]
    },
    hint: 'Give the AI a role, a limit and a style: “You explain things to a 7-year-old. Use at most 2 short sentences and under 30 words. Compare it to something from a child’s life, like toys or school. Never use technical words.”',
  },
]

type Result = { output: string; checks: Check[] } | { error: string }

export function PromptGym({ lab, onExit, onFinish }: LabProps) {
  const [stage, setStage] = useState(0)
  const ch = CHALLENGES[stage]
  const [prompts, setPrompts] = useState(CHALLENGES.map((c) => c.starter))
  const [results, setResults] = useState<Result[] | null>(null)
  const [running, setRunning] = useState(false)
  const [attempts, setAttempts] = useState<number[]>(CHALLENGES.map(() => 0))
  const [showHint, setShowHint] = useState(false)

  const passed = (r: Result) => 'checks' in r && r.checks.every((c) => c.pass)
  const allPass = !!results && results.every(passed)
  const passCount = results?.filter(passed).length ?? 0

  const run = async () => {
    setRunning(true)
    setResults(null)
    setAttempts((a) => a.map((n, i) => (i === stage ? n + 1 : n)))
    const out = await Promise.all(
      ch.tests.map(async (t): Promise<Result> => {
        try {
          const r = await ask({ system: prompts[stage], messages: [{ role: 'user', content: t.input }], maxTokens: 300 })
          const output = textOf(r)
          return { output, checks: ch.grade(output, t) }
        } catch (e) {
          return { error: liveErrorText(e) }
        }
      }),
    )
    setResults(out)
    setRunning(false)
  }

  const tries = attempts[stage]
  const coach: Coach = (() => {
    if (tries === 0) return { pose: 'curious', text: `Here is a prompt that fails. Run it first and see how. Then fix it, run it again, and keep going until all ${ch.tests.length} tests pass.` }
    if (running) return { pose: 'thinking', text: `Sending your prompt with each of the ${ch.tests.length} test messages to the AI…` }
    if (!results) return { pose: 'thinking', text: 'Ready when you are.' }
    if (allPass) return { pose: 'proud', text: `All ${ch.tests.length} pass${tries > 1 ? ` after ${tries} tries` : ''}! The grader is plain code, so it can't be sweet-talked. Your prompt earned it.` }
    if (passCount > 0) return { pose: 'learning', text: `${passCount} of ${ch.tests.length} pass. Look at the red checks: what exactly did the AI do that you didn't want? Say that in the prompt.` }
    return { pose: 'oops', text: tries === 1 ? 'Failed, as expected: a vague prompt gets a chatty answer. Be specific about the output.' : 'Still failing. Be more exact, or peek at my hint.' }
  })()

  const next = () => {
    if (stage < CHALLENGES.length - 1) {
      setStage(stage + 1)
      setResults(null)
      setShowHint(false)
      return
    }
    onFinish([
      ...CHALLENGES.map((c, i) => `Fixed “${c.title}” in ${attempts[i]} run${attempts[i] === 1 ? '' : 's'}`),
      `Every prompt passed ${CHALLENGES.reduce((s, c) => s + c.tests.length, 0)} graded tests`,
    ])
  }

  return (
    <LabFrame
      lab={lab}
      stages={CHALLENGES.map((c) => c.title)}
      stage={stage}
      coach={coach}
      goal={tries === 0 ? 'Run the failing prompt' : `Edit the prompt until all ${ch.tests.length} tests pass (${passCount}/${ch.tests.length})`}
      ready={allPass && !running}
      onNext={next}
      onExit={onExit}
    >
      <div className="brief">
        <strong>The job</strong>
        <p>{ch.brief}</p>
      </div>
      <LiveGate what="The grader sends your prompt to a real AI model, then checks each answer with code.">
        <label className="prompt-edit">
          <span>Your prompt (the system prompt)</span>
          <textarea
            className="lab-input"
            rows={4}
            value={prompts[stage]}
            onChange={(e) => setPrompts((p) => p.map((x, i) => (i === stage ? e.target.value : x)))}
            disabled={running}
          />
        </label>
        <div className="label-row">
          <button className="btn btn--gold" onClick={run} disabled={running || !prompts[stage].trim()}>
            {running ? 'Running…' : tries === 0 ? '▶️ Run the grader' : '▶️ Run again'}
          </button>
          {tries > 0 && !allPass && (
            <button className="btn-link" onClick={() => setShowHint((h) => !h)}>
              💡 {showHint ? 'Hide' : 'Papi’s'} hint
            </button>
          )}
        </div>
        {showHint && <p className="hint">{ch.hint}</p>}

        <ol className="tests">
          {ch.tests.map((t, i) => {
            const r = results?.[i]
            return (
              <li key={i} className={`test ${r ? (passed(r) ? 'test--pass' : 'test--fail') : ''}`}>
                <p className="test-in">
                  <small>Test {i + 1}</small> {t.input}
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
        <UnderTheHood title="What exactly is sent?">
          <p>For each test, one request like this goes to the model. Nothing else is added.</p>
          <pre className="code">
            {JSON.stringify({ system: prompts[stage], messages: [{ role: 'user', content: ch.tests[0].input }] }, null, 2)}
          </pre>
          <p>The checks are ordinary code (string matching and JSON parsing), the same way real teams test their prompts before shipping.</p>
        </UnderTheHood>
      </LiveGate>
    </LabFrame>
  )
}

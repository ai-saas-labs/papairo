import { useRef, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { LiveGate } from '../LiveGate'
import { LiveBadge, Learned, Reads, Typed, reply, runTools, liveErrorText, type Step } from '../kit'
import type { ToolDef } from '../live'
import { shelf } from '../shelf'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'plain', chapter: 0 },
  { id: 'tools', chapter: 1 },
  { id: 'rules', chapter: 1 },
  { id: 'run', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const GOAL = 'Plan a pizza party at Papi’s Pizza for 6 friends. Each person eats 3 slices, and each pizza has 8 slices. Add garlic bread if it fits. Spend no more than $40. Tell me exactly what to order and the total price.'

const DEFAULT_MENU = `Margherita pizza: $9
Pepperoni pizza: $11
Veggie pizza: $10
Garlic bread: $4
Today's special: Mango and chilli pizza, $12`

/** Works out sums like "2 * 9 + 11". Only numbers and + - * / ( ) are allowed. */
function calc(expr: string) {
  const e = String(expr ?? '').replace(/[$,\s]/g, '')
  if (!/^[\d.+\-*/()]+$/.test(e)) return 'Error: I can only work with numbers and + - * / ( )'
  try {
    const v = Function(`"use strict"; return (${e})`)() as number
    return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : 'Error: that sum has no answer'
  } catch {
    return 'Error: I could not read that sum'
  }
}

type ToolPick = { id: string; emoji: string; label: string; def: ToolDef; useful: boolean }

const RULES = ['Before you answer, add up the total with the calculator.', 'If the total is over budget, change the plan and check again.', 'Look up real prices. Never guess a price.']

export function AgentLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const menu = shelf.menu() ?? DEFAULT_MENU
  const [plain, setPlain] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [rules, setRules] = useState<string[]>([])
  const [steps, setSteps] = useState<Step[]>([])
  const [state, setState] = useState<'idle' | 'running' | 'waiting' | 'done'>('idle')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const go = useRef<(() => void) | null>(null)

  const TOOLS: ToolPick[] = [
    { id: 'get_menu', emoji: '🍕', label: 'Menu lookup', useful: true, def: { name: 'get_menu', description: 'Gives the full menu of Papi’s Pizza with prices.', input_schema: { type: 'object', properties: {} } } },
    {
      id: 'calculator',
      emoji: '🧮',
      label: 'Calculator',
      useful: true,
      def: { name: 'calculator', description: 'Works out a sum exactly. Give it an expression like "2 * 9 + 4".', input_schema: { type: 'object', properties: { expression: { type: 'string', description: 'The sum to work out, like 2 * 9 + 4' } }, required: ['expression'] } },
    },
    { id: 'get_time', emoji: '🕒', label: 'Clock', useful: false, def: { name: 'get_time', description: 'Tells the current date and time.', input_schema: { type: 'object', properties: {} } } },
    { id: 'weather', emoji: '🌦️', label: 'Weather', useful: false, def: { name: 'weather', description: 'Tells today’s weather.', input_schema: { type: 'object', properties: {} } } },
  ]
  const run = (name: string, input: Record<string, unknown>) => {
    if (name === 'get_menu') return menu
    if (name === 'calculator') return calc(String(input.expression ?? ''))
    if (name === 'get_time') return new Date().toLocaleString()
    if (name === 'weather') return 'Sunny, 24°C'
    return `Error: no tool called ${name}`
  }
  const system = ['You are a planning agent. Work step by step and use your tools.', ...rules.map((r) => `- ${r}`), 'End with the final plan: what to order and the total price.'].join('\n')

  const askPlain = async () => {
    setBusy(true)
    setError('')
    try {
      setPlain(await reply('Keep it short.', [{ role: 'user', text: GOAL }], 400))
    } catch (e) {
      setError(liveErrorText(e))
    }
    setBusy(false)
  }

  const start = async () => {
    setSteps([])
    setState('running')
    setError('')
    try {
      await runTools({
        system,
        question: GOAL,
        tools: TOOLS.filter((t) => picked.includes(t.id)).map((t) => t.def),
        run,
        showThinking: true,
        maxRounds: 8,
        onStep: (s) => setSteps((ss) => [...ss, s]),
        gate: () =>
          new Promise<void>((res) => {
            setState('waiting')
            go.current = () => {
              setState('running')
              res()
            }
          }),
      })
      setState('done')
    } catch (e) {
      setError(liveErrorText(e))
      setState('idle')
    }
  }

  const toolCalls = steps.filter((s) => s.kind === 'call').length
  const answer = steps.find((s) => s.kind === 'answer')
  const usefulPicked = TOOLS.filter((t) => t.useful).every((t) => picked.includes(t.id))

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let oops: ReactNode | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'plain') {
    pose = plain ? 'investigating' : 'curious'
    say = 'Here is a real job for an AI. First, give it to a plain AI with no tools.'
    task = 'Send the job to the plain AI'
    ready = !!plain && !busy
    win = 'Where did those prices come from? It never saw the menu, and it never checked the sum. One guess, and done.'
    winIcon = '🤔'
  } else if (id === 'tools') {
    pose = 'building'
    say = 'An agent needs tools. Pick the ones that help with this job. Not every tool is useful.'
    task = 'Pick the tools this job needs'
    ready = usefulPicked
    if (picked.length >= 2 && !usefulPicked) oops = 'What does it need to know prices? And to add them up exactly?'
    win = picked.length > 2 ? 'Good. Extra tools are fine: the agent decides for itself which ones to use.' : 'Exactly the right tools: one to look up prices, one to add them up.'
    winIcon = '🧰'
  } else if (id === 'rules') {
    pose = 'thinking'
    say = 'Now tell it how to work. Agents get much better when they check their own work.'
    task = 'Add at least 2 rules'
    ready = rules.length >= 2
    win = 'Your agent is ready: a goal, tools, and rules for checking itself.'
  } else if (id === 'run') {
    pose = state === 'done' ? 'proud' : state === 'idle' ? 'excited' : 'thinking'
    say = state === 'idle' ? 'Run your agent. It works in rounds, and you press Next to let it take each one.' : state === 'done' ? `Done in ${toolCalls} tool call${toolCalls === 1 ? '' : 's'}. Compare this plan with the plain AI’s guess.` : 'Read what it is doing, then let it take the next step.'
    task = state === 'idle' ? 'Start the agent' : state === 'waiting' ? 'Press Next step' : undefined
    ready = state === 'done'
    win = 'It looked up real prices, did exact sums, and checked against your budget. That loop of think, act, check is what makes it an agent.'
    winIcon = '🤖'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you built has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Gave your agent ${picked.length} tools and ${rules.length} rules`, `It made ${toolCalls} tool call${toolCalls === 1 ? '' : 's'} on its own`, 'Watched every round: think, act, check'])
  }

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} oops={oops} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {(id === 'plain' || id === 'run') && (
        <div className="goal-card">
          <small>🎯 The job</small>
          <p>{GOAL}</p>
        </div>
      )}

      {id === 'plain' && (
        <LiveGate what="Here a real AI tries the job.">
          {!plain ? (
            <button className="btn btn--gold btn--xl" onClick={askPlain} disabled={busy}>
              {busy ? 'The AI is answering…' : '⚪ Send it to a plain AI'}
            </button>
          ) : (
            <div className="agent-answer">
              <div className="qa-head">
                <strong>⚪ Plain AI</strong>
                <LiveBadge />
              </div>
              <p>
                <Typed text={plain} />
              </p>
            </div>
          )}
          {error && <p className="lab-error">{error}</p>}
        </LiveGate>
      )}

      {id === 'tools' && (
        <div className="options">
          {TOOLS.map((t) => (
            <button key={t.id} className={`option ${picked.includes(t.id) ? 'chosen' : ''}`} onClick={() => setPicked((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]))}>
              <span className="option-emoji">{t.emoji}</span>
              <span>
                {picked.includes(t.id) ? '✓ ' : ''}
                {t.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {id === 'rules' && (
        <>
          <div className="rule-chips">
            {RULES.map((r) => (
              <button key={r} className={`rule-chip ${rules.includes(r) ? 'rule-chip--on' : ''}`} onClick={() => setRules((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]))}>
                {rules.includes(r) ? '✓ ' : '+ '}
                {r}
              </button>
            ))}
          </div>
          <Reads title="Your agent’s instructions" text={system} open />
        </>
      )}

      {id === 'run' && (
        <LiveGate what="Here your agent runs on a real AI.">
          <div className="qa-head">
            <strong>🤖 Your agent</strong>
            <LiveBadge thinking={state === 'running'} />
          </div>
          <ol className="lx-rounds">
            {steps.map((s, i) => (
              <li key={i} className={`lx-round lx-round--${s.kind}`}>
                {s.kind === 'think' && (
                  <>
                    <b>🧠 Thinks</b>
                    <p>{s.text.length > 400 ? `${s.text.slice(0, 400)}…` : s.text}</p>
                  </>
                )}
                {s.kind === 'call' && (
                  <>
                    <b>📞 Uses a tool</b>
                    <code>
                      {s.tool}({s.input.expression ? `"${String(s.input.expression)}"` : ''})
                    </code>
                  </>
                )}
                {s.kind === 'result' && (
                  <>
                    <b>👀 Sees</b>
                    <code>{s.output}</code>
                  </>
                )}
                {s.kind === 'answer' && (
                  <>
                    <b>✅ Final plan</b>
                    <p>
                      <Typed text={s.text} />
                    </p>
                  </>
                )}
              </li>
            ))}
            {state === 'running' && <li className="lx-round lx-round--busy">The agent is working…</li>}
          </ol>
          {state === 'idle' && (
            <button className="btn btn--gold btn--xl" onClick={start}>
              ▶ Start the agent
            </button>
          )}
          {state === 'waiting' && (
            <button className="btn btn--primary btn--xl" onClick={() => go.current?.()}>
              Next step ▶
            </button>
          )}
          {state === 'done' && answer && plain && (
            <details className="reads">
              <summary>⚪ The plain AI’s guess, for comparison</summary>
              <pre>{plain}</pre>
            </details>
          )}
          {error && <p className="lab-error">{error}</p>}
        </LiveGate>
      )}

      {id === 'learned' && (
        <Learned term="AI agent">
          An AI that works towards a goal in a loop: think, use a tool, look at the result, and go again until the job is done. The tools and the checking are what make it more than a chatbot.
        </Learned>
      )}
    </LabShell>
  )
}

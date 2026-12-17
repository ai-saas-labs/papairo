import { useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { LiveGate } from '../LiveGate'
import { Chat, Compare, Learned, Trail, reply, runTools, liveErrorText, type Line, type Step } from '../kit'
import type { ToolDef } from '../live'
import { shelf } from '../shelf'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'ask1', chapter: 0 },
  { id: 'clock', chapter: 1 },
  { id: 'menu', chapter: 1 },
  { id: 'ask2', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const Q_TIME = 'What time is it right now?'
const Q_MENU = 'What is today’s special at Papi’s Pizza?'
const SYSTEM = 'You are a helpful assistant. Keep answers short: two sentences at most.'

const DEFAULT_MENU = `Margherita pizza: $9
Pepperoni pizza: $11
Veggie pizza: $10
Garlic bread: $4
Today's special: Mango and chilli pizza, $12`

type Card = { name: string; description: string }

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)

const toolDef = (c: Card): ToolDef => ({ name: slug(c.name) || 'my_tool', description: c.description.trim(), input_schema: { type: 'object', properties: {} } })

type Turn = { role: 'user' | 'assistant'; text: string; steps?: Step[] }

export function ToolsLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [clock, setClock] = useState<Card>({ name: '', description: '' })
  const [menuCard, setMenuCard] = useState<Card>({ name: '', description: '' })
  const [menu, setMenu] = useState(shelf.menu() ?? DEFAULT_MENU)
  const [c1, setC1] = useState<Turn[]>([])
  const [c2, setC2] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [calls, setCalls] = useState(0)

  const tools = [toolDef(clock), toolDef(menuCard)]
  const run = (name: string) => {
    setCalls((n) => n + 1)
    if (name === tools[0].name) return new Date().toLocaleString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    if (name === tools[1].name) return menu.trim() || '(the menu is empty)'
    return `Error: there is no tool called ${name}`
  }

  const askPlain = async (text: string) => {
    const t: Turn[] = [...c1, { role: 'user', text }]
    setC1(t)
    setBusy(true)
    setError('')
    try {
      setC1([...t, { role: 'assistant', text: await reply(SYSTEM, [{ role: 'user', text }], 250) }])
    } catch (e) {
      setError(liveErrorText(e))
      setC1(c1)
    }
    setBusy(false)
  }

  const askTools = async (text: string) => {
    const t: Turn[] = [...c2, { role: 'user', text }]
    setC2(t)
    setBusy(true)
    setError('')
    try {
      const r = await runTools({ system: SYSTEM, question: text, tools, run })
      setC2([...t, { role: 'assistant', text: r.answer || '(no words came back)', steps: r.steps }])
    } catch (e) {
      setError(liveErrorText(e))
      setC2(c2)
    }
    setBusy(false)
  }

  const lines = (t: Turn[]): Line[] => t.map((x) => ({ role: x.role === 'user' ? 'user' : 'bot', text: x.text, extra: x.steps ? <Trail steps={x.steps} /> : undefined }))
  const asked = (t: Turn[], q: string) => t.some((x) => x.role === 'user' && x.text === q)
  const answerTo = (t: Turn[], q: string) => {
    const i = t.findIndex((x) => x.role === 'user' && x.text === q)
    return i >= 0 ? t[i + 1] : undefined
  }
  const usedTool = (q: string) => answerTo(c2, q)?.steps?.some((s) => s.kind === 'call')

  const cardOk = (c: Card) => slug(c.name).length >= 3 && c.description.trim().split(/\s+/).length >= 4

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let oops: ReactNode | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'ask1') {
    pose = c1.length ? 'oops' : 'investigating'
    say = 'This live AI has no tools. Ask it two simple things.'
    task = 'Ask both questions'
    ready = asked(c1, Q_TIME) && asked(c1, Q_MENU) && !busy
    win = 'It can’t answer! An AI only knows what it learned in training. It has no clock, and it has never seen your menu.'
    winIcon = '🤷'
  } else if (id === 'clock') {
    pose = 'building'
    say = 'Let’s build its first tool: a clock. Fill in the tool card. The AI will read your description to decide when to use it.'
    task = !slug(clock.name) ? 'Give the tool a name' : 'Describe what it does (at least 4 words)'
    ready = cardOk(clock)
    win = 'Look at the box: that is your tool, written the way the AI receives it.'
    winIcon = '🕒'
  } else if (id === 'menu') {
    pose = 'building'
    say = 'Second tool: your shop menu. Write the menu too. Your tool will hand it to the AI.'
    task = !slug(menuCard.name) ? 'Give the tool a name' : 'Describe what it does (at least 4 words)'
    ready = cardOk(menuCard) && slug(menuCard.name) !== slug(clock.name) && menu.trim().length > 0
    if (slug(menuCard.name) && slug(menuCard.name) === slug(clock.name)) oops = 'Each tool needs its own name.'
    win = 'Two tools ready. Now plug them into the AI.'
    winIcon = '🍕'
  } else if (id === 'ask2') {
    pose = c2.length ? 'proud' : 'curious'
    say = 'Your tools are plugged in. Ask the same two questions, and watch what the AI does.'
    task = 'Ask both questions again'
    ready = asked(c2, Q_TIME) && asked(c2, Q_MENU) && !busy && c2.length >= 4
    win =
      usedTool(Q_TIME) && usedTool(Q_MENU)
        ? 'The AI chose your tool by itself, called it, read what came back, and answered correctly. You never told it which tool to use.'
        : 'Look at the trail under each answer. If it skipped a tool, make that tool’s description clearer and ask again.'
    winIcon = '🧰'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'Two words for what you just built.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (id === 'menu') shelf.saveMenu(menu)
    if (!last) return next()
    onFinish([`Built 2 tools: ${tools.map((t) => t.name).join(' and ')}`, `The live AI called your tools ${calls} time${calls === 1 ? '' : 's'}`, 'Saw the AI turn “I can’t know” into a correct answer'])
  }

  const card = (c: Card, set: (c: Card) => void, icon: string, nameHint: string, descHints: string[]) => (
    <div className="tool-card">
      <p className="tool-card-title">
        <span aria-hidden>{icon}</span> Tool card
      </p>
      <label className="field">
        <span>Name</span>
        <input className="lab-input" value={c.name} onChange={(e) => set({ ...c, name: e.target.value.slice(0, 40) })} placeholder={nameHint} />
      </label>
      <label className="field">
        <span>What it does (the AI reads this)</span>
        <textarea className="lab-input" rows={2} value={c.description} onChange={(e) => set({ ...c, description: e.target.value.slice(0, 200) })} placeholder={descHints[0]} />
      </label>
      {!c.description && (
        <div className="lx-chat-suggest">
          {descHints.map((h) => (
            <button key={h} className="chip-q" onClick={() => set({ ...c, description: h, name: c.name || nameHint })}>
              {h}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  const defBox = (c: Card) => (
    <details className="reads" open>
      <summary>
        <span aria-hidden>🔌</span> What the AI receives
      </summary>
      <pre>{JSON.stringify(toolDef(c), null, 2)}</pre>
    </details>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} oops={oops} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'ask1' && (
        <LiveGate what="Here you chat with a real AI.">
          <Chat name="AI · no tools" emoji="⚪" lines={lines(c1)} busy={busy} error={error} onSend={askPlain} suggestions={[Q_TIME, Q_MENU].filter((q) => !asked(c1, q))} tapOnly />
        </LiveGate>
      )}

      {id === 'clock' && (
        <>
          {card(clock, setClock, '🕒', 'get_time', ['Tells you the current date and time.', 'Use this when someone asks what time or day it is.'])}
          {defBox(clock)}
        </>
      )}

      {id === 'menu' && (
        <>
          {card(menuCard, setMenuCard, '🍕', 'get_menu', ['Gives the full menu of Papi’s Pizza, with prices and today’s special.', 'Use this for any question about food or prices at the shop.'])}
          <label className="field">
            <span>What it gives back: your menu</span>
            <textarea className="lab-input" rows={5} value={menu} onChange={(e) => setMenu(e.target.value.slice(0, 800))} />
          </label>
          {defBox(menuCard)}
        </>
      )}

      {id === 'ask2' && (
        <LiveGate what="Here a real AI uses your tools.">
          <div className="plugged">
            {tools.map((t) => (
              <span key={t.name}>🔌 {t.name}</span>
            ))}
          </div>
          <Chat name="AI + your tools" emoji="🧰" lines={lines(c2)} busy={busy} error={error} onSend={askTools} suggestions={[Q_TIME, Q_MENU].filter((q) => !asked(c2, q))} placeholder="Ask anything…" />
          {[Q_MENU, Q_TIME].map((q) => {
            const b = answerTo(c1, q)?.text
            const a = answerTo(c2, q)?.text
            return b && a ? <Compare key={q} q={q} before={b} after={a} /> : null
          })}
        </LiveGate>
      )}

      {id === 'learned' && (
        <>
          <Learned term="Tool">A small program the AI is allowed to ask for. The AI never runs it itself. It asks, your app runs it, and the answer goes back to the AI.</Learned>
          <Learned term="MCP">A standard way to describe tools, like one plug that fits every socket. Write a tool once as an MCP server, and many AI apps can use it.</Learned>
        </>
      )}
    </LabShell>
  )
}

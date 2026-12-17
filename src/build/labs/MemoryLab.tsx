import { useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { LiveGate } from '../LiveGate'
import { Chat, Learned, Reads, reply, liveErrorText, type Line } from '../kit'
import { botPrompt, shelf } from '../shelf'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'chat1', chapter: 0 },
  { id: 'chat2', chapter: 0 },
  { id: 'box', chapter: 1 },
  { id: 'chat3', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

type Turn = { role: 'user' | 'assistant'; text: string }

/** What the AI is sent for one reply: the instructions plus every message so far. Shown to the learner. */
function sentText(system: string, turns: Turn[]) {
  const parts = []
  if (system.trim()) parts.push(`[Instructions]\n${system.trim()}`)
  turns.forEach((t) => parts.push(`[${t.role === 'user' ? 'You' : 'AI'}] ${t.text}`))
  return parts.join('\n\n')
}

export function MemoryLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const saved = shelf.bot()
  const bot = saved ?? { name: 'Papi Bot', emoji: '🐦', job: 'a friendly chat buddy', personality: 'warm and friendly', rules: ['Keep answers short: two sentences at most.'] }
  const baseSystem = botPrompt(bot)
  const [c1, setC1] = useState<Turn[]>([])
  const [c2, setC2] = useState<Turn[]>([])
  const [c3, setC3] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lastSent, setLastSent] = useState(0)
  const [facts, setFacts] = useState<{ text: string; on: boolean }[] | null>(null)
  const [own, setOwn] = useState('')

  const memory = (facts ?? []).filter((f) => f.on).map((f) => f.text)
  const memSystem = memory.length ? `${baseSystem}\n\nWhat you remember about the user from earlier chats:\n${memory.map((m) => `- ${m}`).join('\n')}` : baseSystem

  const send = async (text: string, turns: Turn[], set: (t: Turn[]) => void, system: string) => {
    const t: Turn[] = [...turns, { role: 'user', text }]
    set(t)
    setBusy(true)
    setError('')
    try {
      const out = await reply(system, t.slice(-20))
      set([...t, { role: 'assistant', text: out }])
      setLastSent(t.length)
    } catch (e) {
      setError(liveErrorText(e))
      set(turns)
    }
    setBusy(false)
  }

  const findFacts = async () => {
    setBusy(true)
    setError('')
    try {
      const out = await reply(
        'You help a chatbot remember people. From the chat below, list up to 4 short facts about the user that are worth remembering next time. One fact per line, each starting with "The user". No other words. If there are none, write NONE.',
        [{ role: 'user', text: c1.map((t) => `${t.role === 'user' ? 'User' : 'Bot'}: ${t.text}`).join('\n') }],
        200,
      )
      const list = out
        .split('\n')
        .map((l) => l.replace(/^[-*•\d.\s]+/, '').trim())
        .filter((l) => l && l !== 'NONE')
        .slice(0, 4)
      setFacts(list.map((text) => ({ text, on: false })))
    } catch (e) {
      setError(liveErrorText(e))
    }
    setBusy(false)
  }

  const lines = (t: Turn[]): Line[] => t.map((x) => ({ role: x.role === 'user' ? 'user' : 'bot', text: x.text }))
  const userCount = (t: Turn[]) => t.filter((x) => x.role === 'user').length
  const askedName = (t: Turn[]) => t.some((x) => x.role === 'user' && /name|who am i|remember|about me/i.test(x.text))

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'chat1') {
    pose = 'happy'
    say = `Say hi to ${bot.name}${saved ? ', the bot you built' : ''}. Tell it your name and something you love.`
    task = 'Tell it about yourself, then chat a little'
    ready = userCount(c1) >= 2 && !busy
    win = `Look at the box under the chat. To write each reply, the AI was sent the whole chat again: all ${lastSent} messages.`
    winIcon = '📜'
  } else if (id === 'chat2') {
    pose = c2.length ? 'oops' : 'curious'
    say = 'Now this is a brand new chat, like opening the app tomorrow. Ask it your name.'
    task = 'Ask: “What’s my name?”'
    ready = askedName(c2) && c2.length >= 2 && !busy
    win = 'It forgot you! Look at what it was sent: just your one new message. The old chat was never sent, so to the AI, it never happened.'
    winIcon = '🫥'
  } else if (id === 'box') {
    pose = 'building'
    say = 'Let’s build a memory box. You choose what goes in it. The app will add it to the instructions of every new chat.'
    task = !facts ? 'Find facts in your first chat' : 'Tick the facts to remember'
    ready = memory.length > 0
    win = 'Your memory box is ready. Notice it is just text, added to the instructions.'
  } else if (id === 'chat3') {
    pose = c3.length ? 'proud' : 'curious'
    say = 'Another brand new chat, but now with your memory box. Ask the same question.'
    task = 'Ask: “What’s my name?”'
    ready = askedName(c3) && c3.length >= 2 && !busy
    win = 'It remembers! The AI itself did not change. The app just sent your memory box along with your message.'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'Two big ideas in one lab.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (!last) return next()
    onFinish([`Saw ${bot.name} forget you in a new chat`, `Built a memory box with ${memory.length} fact${memory.length === 1 ? '' : 's'}`, 'Saw exactly what the AI is sent for every reply'])
  }

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'chat1' && (
        <LiveGate what="Here you chat with a real AI.">
          <Chat name={bot.name} emoji={bot.emoji} lines={lines(c1)} busy={busy} error={error} onSend={(t) => send(t, c1, setC1, baseSystem)} suggestions={c1.length ? ['What should I cook tonight?'] : ['Hi! My name is Sam and I love mango ice cream.']} placeholder="Hi! My name is…" />
          {c1.length > 0 && <Reads title={`What the AI was sent for its last reply (${c1.length - (busy ? 0 : 1)} messages)`} text={sentText(baseSystem, c1.slice(0, busy ? c1.length : -1))} open />}
        </LiveGate>
      )}

      {id === 'chat2' && (
        <LiveGate what="Here you chat with a real AI.">
          <Chat name={bot.name} emoji={bot.emoji} lines={lines(c2)} busy={busy} error={error} onSend={(t) => send(t, c2, setC2, baseSystem)} suggestions={c2.length ? [] : ['What’s my name?']} top={<p className="lx-chat-new">🆕 New chat</p>} />
          {c2.length > 0 && <Reads title="What the AI was sent" text={sentText(baseSystem, c2.slice(0, busy ? c2.length : -1))} open />}
        </LiveGate>
      )}

      {id === 'box' && (
        <LiveGate what="Here a real AI finds facts in your chat.">
          <div className="memory-box">
            <p className="memory-title">🧠 {bot.name}’s memory box</p>
            {!facts ? (
              <button className="btn btn--gold btn--xl" onClick={findFacts} disabled={busy}>
                {busy ? 'Reading your first chat…' : '🔍 Find facts in my first chat'}
              </button>
            ) : (
              <>
                {facts.length === 0 && <p className="lab-note">No facts found. Write one yourself below.</p>}
                {facts.map((f, i) => (
                  <label key={i} className={`fact ${f.on ? 'fact--on' : ''}`}>
                    <input type="checkbox" checked={f.on} onChange={() => setFacts((fs) => fs!.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))} />
                    <span>{f.text}</span>
                  </label>
                ))}
                <form
                  className="rule-own"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (own.trim()) setFacts((fs) => [...(fs ?? []), { text: own.trim(), on: true }])
                    setOwn('')
                  }}
                >
                  <input className="lab-input" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Add your own fact…" maxLength={120} aria-label="Your own fact" />
                  <button className="btn btn--gold" disabled={!own.trim()}>
                    Add
                  </button>
                </form>
              </>
            )}
            {error && <p className="lab-error">{error}</p>}
          </div>
          <Reads title="The instructions for every new chat" text={memSystem} open />
        </LiveGate>
      )}

      {id === 'chat3' && (
        <LiveGate what="Here you chat with a real AI.">
          <Chat name={bot.name} emoji={bot.emoji} lines={lines(c3)} busy={busy} error={error} onSend={(t) => send(t, c3, setC3, memSystem)} suggestions={c3.length ? ['What do you know about me?'] : ['What’s my name?']} top={<p className="lx-chat-new">🆕 New chat · 🧠 memory on</p>} />
          {c3.length > 0 && <Reads title="What the AI was sent" text={sentText(memSystem, c3.slice(0, busy ? c3.length : -1))} open />}
        </LiveGate>
      )}

      {id === 'learned' && (
        <>
          <Learned term="Context window">Everything the AI is sent for one reply: the instructions and the chat so far. The AI remembers nothing else. Each reply starts from zero.</Learned>
          <Learned term="Memory">Apps fake memory by saving notes about you, and sending them along with every new chat. Now you know where that “memory” really lives.</Learned>
        </>
      )}
    </LabShell>
  )
}

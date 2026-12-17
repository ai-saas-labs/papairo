import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ask, liveErrorText, textOf, useLive, type Block, type Msg, type ToolDef } from './live'

// ---------- Live AI badge ----------

/** The small badge that tells the learner, every time, that a real live model is answering. */
export function LiveBadge({ thinking }: { thinking?: boolean }) {
  const live = useLive()
  const name = live.model?.includes('haiku') ? 'Claude Haiku' : 'Claude'
  return (
    <span className={`live-badge ${thinking ? 'live-badge--busy' : ''}`} title="A real AI model made by Anthropic answers here. Nothing is pre-written.">
      <i aria-hidden /> Live AI · {name}
    </span>
  )
}

// ---------- Typing effect ----------

/** Shows a finished reply a few letters at a time, so it reads like the AI is writing it. */
export function Typed({ text, onDone }: { text: string; onDone?: () => void }) {
  const [n, setN] = useState(0)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(text.length)
      done.current?.()
      return
    }
    let i = 0
    let raf = 0
    const step = Math.max(2, Math.ceil(text.length / 140))
    const tick = () => {
      i = Math.min(text.length, i + step)
      setN(i)
      if (i < text.length) raf = requestAnimationFrame(tick)
      else done.current?.()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text])
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="caret" aria-hidden />}
    </>
  )
}

// ---------- Chat window ----------

export type Line = {
  role: 'user' | 'bot' | 'note'
  text: string
  /** Anything shown under the bubble, like the steps a tool call took. */
  extra?: ReactNode
  /** Small label above the bubble. */
  tag?: string
  /** Set on a line that has already been typed out once, so it does not type again. */
  shown?: boolean
}

type ChatProps = {
  /** Who the learner is talking to. */
  name: string
  emoji?: string
  lines: Line[]
  busy: boolean
  onSend?: (text: string) => void
  /** Ready-made questions to tap. Tapping one sends it. */
  suggestions?: string[]
  placeholder?: string
  /** An error from the live model, shown inside the chat. */
  error?: string
  /** Anything above the messages, like "new chat" buttons. */
  top?: ReactNode
  /** Hide the text box: the learner taps suggestions only. */
  tapOnly?: boolean
}

/** A real chat window: the main thing on screen in every live lab. */
export function Chat({ name, emoji = '🤖', lines, busy, onSend, suggestions, placeholder = 'Type a message…', error, top, tapOnly }: ChatProps) {
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const [typedUpTo, setTypedUpTo] = useState(lines.length)
  if (lines.length < typedUpTo) setTypedUpTo(lines.length)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [lines.length, busy])
  const send = (t: string) => {
    const text = t.trim()
    if (!text || busy || !onSend) return
    onSend(text)
    setDraft('')
  }
  return (
    <div className="lx-chat">
      <div className="lx-chat-head">
        <span className="lx-chat-avatar" aria-hidden>
          {emoji}
        </span>
        <strong>{name}</strong>
        <LiveBadge thinking={busy} />
      </div>
      {top}
      <div className="lx-chat-body" aria-live="polite">
        {lines.length === 0 && !busy && <p className="lx-chat-empty">No messages yet.</p>}
        {lines.map((l, i) => (
          <div key={i} className={`lx-msg-row lx-msg-row--${l.role}`}>
            {l.tag && <small className="lx-msg-tag">{l.tag}</small>}
            <div className={`lx-msg lx-msg--${l.role}`}>
              {l.role === 'bot' && !l.shown && i >= typedUpTo ? <Typed text={l.text} onDone={() => setTypedUpTo(i + 1)} /> : l.text}
            </div>
            {l.extra}
          </div>
        ))}
        {busy && (
          <div className="lx-msg-row lx-msg-row--bot">
            <div className="lx-msg lx-msg--bot lx-msg--dots" aria-label={`${name} is writing`}>
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
        {error && <p className="lab-error">{error}</p>}
        <div ref={end} />
      </div>
      {suggestions && suggestions.length > 0 && (
        <div className="lx-chat-suggest">
          {suggestions.map((s) => (
            <button key={s} className="chip-q" disabled={busy || !onSend} onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {!tapOnly && onSend && (
        <form
          className="lx-chat-input"
          onSubmit={(e) => {
            e.preventDefault()
            send(draft)
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} maxLength={400} aria-label="Your message" />
          <button className="lx-chat-send" disabled={busy || !draft.trim()} aria-label="Send">
            ➤
          </button>
        </form>
      )}
    </div>
  )
}

// ---------- What the AI reads ----------

/** Shows the hidden text that goes to the AI before the chat (the system prompt), so nothing is a trick. */
export function Reads({ title = 'What the AI reads first', text, empty = 'Nothing. The AI gets no instructions at all.', open }: { title?: string; text: string; empty?: string; open?: boolean }) {
  return (
    <details className="reads" open={open}>
      <summary>
        <span aria-hidden>📜</span> {title}
      </summary>
      <pre>{text.trim() || empty}</pre>
    </details>
  )
}

/** The same question, answered before and after the learner's change. */
export function Compare({ q, before, after }: { q: string; before: string; after: string }) {
  return (
    <div className="compare">
      <p className="compare-q">“{q}”</p>
      <div className="compare-cols">
        <div className="compare-col compare-col--before">
          <small>Before</small>
          <p>{before}</p>
        </div>
        <div className="compare-col compare-col--after">
          <small>After</small>
          <p>{after}</p>
        </div>
      </div>
    </div>
  )
}

/** A short "you just learned" note at the end of a lab. Two or three lines at most. */
export function Learned({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="learned">
      <small>You just learned</small>
      <h2>{term}</h2>
      <p>{children}</p>
    </div>
  )
}

// ---------- Talking to the live model ----------

/** Sends one chat turn to the live model and returns the reply text. */
export async function reply(system: string, history: { role: 'user' | 'assistant'; text: string }[], maxTokens = 400): Promise<string> {
  const r = await ask({ system: system || undefined, messages: history.map((h) => ({ role: h.role, content: h.text })), maxTokens })
  return textOf(r) || '(no words came back)'
}

export type Step =
  | { kind: 'think'; text: string }
  | { kind: 'call'; tool: string; input: Record<string, unknown> }
  | { kind: 'result'; tool: string; output: string }
  | { kind: 'answer'; text: string }

/**
 * Runs the real tool loop: the model asks for a tool, the browser runs it, the result goes back, and so on
 * until the model answers. `onStep` sees every step as it happens.
 */
export async function runTools(opts: {
  system?: string
  question: string
  tools: ToolDef[]
  run: (name: string, input: Record<string, unknown>) => string
  onStep?: (s: Step) => void
  showThinking?: boolean
  maxRounds?: number
  /** Wait for the learner between rounds. Resolve to go on. */
  gate?: () => Promise<void>
}): Promise<{ steps: Step[]; answer: string }> {
  const steps: Step[] = []
  const push = (s: Step) => {
    steps.push(s)
    opts.onStep?.(s)
  }
  const messages: Msg[] = [{ role: 'user', content: opts.question }]
  for (let round = 0; round < (opts.maxRounds ?? 6); round++) {
    const r = await ask({ system: opts.system, messages, tools: opts.tools.length ? opts.tools : undefined, showThinking: opts.showThinking, effort: opts.showThinking ? 'medium' : 'low', maxTokens: 900 })
    for (const b of r.content) {
      if (b.type === 'thinking' && typeof b.thinking === 'string' && b.thinking.trim()) push({ kind: 'think', text: b.thinking.trim() })
    }
    const calls = r.content.filter((b): b is Extract<Block, { type: 'tool_use' }> => b.type === 'tool_use' && 'name' in b)
    const said = textOf(r)
    if (r.stop_reason !== 'tool_use' || calls.length === 0) {
      push({ kind: 'answer', text: said || '(no words came back)' })
      return { steps, answer: said }
    }
    if (said) push({ kind: 'think', text: said })
    messages.push({ role: 'assistant', content: r.content.filter((b) => b.type !== 'thinking' || ('signature' in b && b.signature)) })
    const results: Block[] = []
    for (const c of calls) {
      push({ kind: 'call', tool: c.name, input: c.input ?? {} })
      let out: string
      try {
        out = opts.run(c.name, c.input ?? {})
      } catch (e) {
        out = `Error: ${e instanceof Error ? e.message : String(e)}`
      }
      push({ kind: 'result', tool: c.name, output: out })
      results.push({ type: 'tool_result', tool_use_id: c.id, content: out })
    }
    messages.push({ role: 'user', content: results })
    if (opts.gate) await opts.gate()
  }
  const msg = 'I ran out of steps before finishing.'
  push({ kind: 'answer', text: msg })
  return { steps, answer: msg }
}

/** The steps of a tool run, drawn as a small trail under the answer. */
export function Trail({ steps }: { steps: Step[] }) {
  const shown = steps.filter((s) => s.kind !== 'answer')
  if (!shown.length) return <p className="trail-none">No tools used. It answered from what it already knows.</p>
  return (
    <ol className="trail">
      {shown.map((s, i) => (
        <li key={i} className={`trail-${s.kind}`}>
          {s.kind === 'think' && (
            <>
              <b>🧠 Thinks</b> <span>{s.text.length > 220 ? `${s.text.slice(0, 220)}…` : s.text}</span>
            </>
          )}
          {s.kind === 'call' && (
            <>
              <b>📞 Calls your tool</b> <code>{s.tool}({Object.keys(s.input).length ? JSON.stringify(s.input) : ''})</code>
            </>
          )}
          {s.kind === 'result' && (
            <>
              <b>📦 Your tool answers</b> <code>{s.output.length > 200 ? `${s.output.slice(0, 200)}…` : s.output}</code>
            </>
          )}
        </li>
      ))}
    </ol>
  )
}

export { liveErrorText }

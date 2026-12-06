import { useEffect, useState } from 'react'

/** A content block as the live model returns it (text, thinking, tool_use, and the rest). */
export type Block =
  | { type: 'text'; text: string }
  | { type: 'thinking'; thinking: string; signature?: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; tool_use_id: string; content: string; is_error?: boolean }
  | { type: string; [k: string]: unknown }

export type Msg = { role: 'user' | 'assistant'; content: string | Block[] }
export type ToolDef = { name: string; description: string; input_schema: Record<string, unknown> }
export type Reply = { content: Block[]; stop_reason: string; model: string; usage: { input: number; output: number } }

export type LiveStatus = 'checking' | 'ready' | 'off'

let status: Promise<{ ready: boolean; model?: string }> | null = null

/** Whether the live model is switched on for this site. Checked once per visit. */
export function useLive() {
  const [s, setS] = useState<{ status: LiveStatus; model?: string }>({ status: 'checking' })
  useEffect(() => {
    status ??= fetch('/api/llm')
      .then((r) => (r.ok ? r.json() : { ready: false }))
      .catch(() => ({ ready: false }))
    status.then((r) => setS({ status: r.ready ? 'ready' : 'off', model: r.model }))
  }, [])
  return s
}

export class LiveError extends Error {
  constructor(public code: string) {
    super(code)
  }
}

export async function ask(body: { system?: string; messages: Msg[]; tools?: ToolDef[]; showThinking?: boolean; effort?: 'low' | 'medium'; maxTokens?: number }): Promise<Reply> {
  const r = await fetch('/api/llm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await r.json().catch(() => ({ error: 'upstream' }))
  if (!r.ok) throw new LiveError(data.error ?? 'upstream')
  return data as Reply
}

export const textOf = (r: Reply) =>
  r.content
    .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()

export const liveErrorText = (e: unknown) => {
  const code = e instanceof LiveError ? e.code : 'network'
  return (
    {
      not_configured: 'The live model is not switched on for this site yet.',
      rate_limited: 'Papi is getting lots of requests right now. Wait a minute and try again.',
      too_long: 'That is too much text for one go. Try something shorter.',
      network: 'Could not reach the live model. Check your connection and try again.',
    }[code] ?? 'The live model had a hiccup. Try again.'
  )
}

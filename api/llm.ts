/**
 * The one server piece of Papairo: a thin, capped relay to Claude for the Build labs that need a live model
 * (Prompt gym, Chat with your notes, Build Papi a helper).
 *
 * Runs as a Vercel Function. Set ANTHROPIC_API_KEY in the Vercel project's environment variables.
 * Optional: PAPAIRO_MODEL to choose another Claude model.
 *
 * The browser builds every prompt and runs every tool itself, so learners see exactly what is sent.
 * This file only adds the key and enforces limits.
 */
import Anthropic from '@anthropic-ai/sdk'

const MODEL = process.env.PAPAIRO_MODEL || 'claude-opus-5-5'
// Server-side refusal fallbacks are only offered on the newest models.
const FALLBACKS = /^claude-(opus-5|sonnet-5-5|fable-5)/.test(MODEL)

const MAX_CHARS = 40_000
const MAX_TOKENS = 1500
const MAX_TOOLS = 8

// A light per-instance limit. Serverless instances are short-lived, so this is a speed bump, not a wall:
// set a spend limit on the API key in the Claude Console as well.
const WINDOW_MS = 60_000
const PER_WINDOW = 20
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > PER_WINDOW
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

type Body = {
  system?: string
  messages: Anthropic.Beta.BetaMessageParam[]
  tools?: Anthropic.Beta.BetaTool[]
  /** Return Claude's reasoning summary, for the agent lab's "think" step. */
  showThinking?: boolean
  /** low for quick one-shot answers, medium for the agent. */
  effort?: 'low' | 'medium'
  maxTokens?: number
}

/** GET tells the page whether the live model is switched on, so it never pretends. */
export function GET() {
  return json({ ready: Boolean(process.env.ANTHROPIC_API_KEY), model: MODEL })
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: 'not_configured' }, 503)
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  if (limited(ip)) return json({ error: 'rate_limited' }, 429)

  let body: Body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'bad_json' }, 400)
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 40) return json({ error: 'bad_messages' }, 400)
  if (JSON.stringify(body).length > MAX_CHARS) return json({ error: 'too_long' }, 413)
  if (body.tools && (!Array.isArray(body.tools) || body.tools.length > MAX_TOOLS)) return json({ error: 'bad_tools' }, 400)

  const client = new Anthropic()
  try {
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: Math.min(body.maxTokens ?? 800, MAX_TOKENS),
      system: body.system?.slice(0, 8000) || undefined,
      messages: body.messages,
      tools: body.tools?.map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema })),
      thinking: { type: 'adaptive', display: body.showThinking ? 'summarized' : 'omitted' },
      output_config: { effort: body.effort === 'medium' ? 'medium' : 'low' },
      ...(FALLBACKS ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    })
    return json({ content: msg.content, stop_reason: msg.stop_reason, model: msg.model, usage: { input: msg.usage.input_tokens, output: msg.usage.output_tokens } })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'rate_limited' }, 429)
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'not_configured' }, 503)
    if (e instanceof Anthropic.BadRequestError) return json({ error: 'bad_request', detail: e.message }, 400)
    if (e instanceof Anthropic.APIError) return json({ error: 'upstream', detail: e.message }, 502)
    return json({ error: 'upstream' }, 502)
  }
}

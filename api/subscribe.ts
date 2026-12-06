/**
 * "Tell me when new labs open": saves an email to the Neon Postgres database.
 *
 * Runs as a Vercel Function. Needs DATABASE_URL (the Neon connection string) in the Vercel project's
 * environment variables. The table is created on first use:
 *
 *   subscribers(email text primary key, source text, created_at timestamptz, updated_at timestamptz)
 *
 * To see who signed up, run in the Neon SQL editor:  select * from subscribers order by created_at desc;
 */
import { neon } from '@neondatabase/serverless'

declare const process: { env: Record<string, string | undefined> }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// A light per-instance limit. Serverless instances are short-lived, so this is a speed bump, not a wall.
const WINDOW_MS = 10 * 60_000
const PER_WINDOW = 5
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > PER_WINDOW
}

let ready: Promise<unknown> | null = null

export async function POST(request: Request) {
  const url = process.env.DATABASE_URL
  if (!url) return json({ error: 'Signups are not set up yet.' }, 503)

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
  if (limited(ip)) return json({ error: 'Too many tries. Please wait a few minutes.' }, 429)

  let body: { email?: unknown; source?: unknown; website?: unknown }
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }

  // Honeypot: a hidden field people never fill in. Pretend it worked so bots move on.
  if (typeof body.website === 'string' && body.website !== '') return json({ ok: true })

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL.test(email)) return json({ error: 'That email does not look right.' }, 400)
  const source = typeof body.source === 'string' ? body.source.slice(0, 40) : null

  try {
    const sql = neon(url)
    ready ??= sql`create table if not exists subscribers (
      email text primary key,
      source text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`.catch((e) => {
      ready = null
      throw e
    })
    await ready
    await sql`insert into subscribers (email, source) values (${email}, ${source})
      on conflict (email) do update set updated_at = now()`
    return json({ ok: true })
  } catch (e) {
    console.error('subscribe failed', e)
    return json({ error: 'Could not save that right now. Please try again later.' }, 500)
  }
}

export function GET() {
  return json({ error: 'Use POST.' }, 405)
}

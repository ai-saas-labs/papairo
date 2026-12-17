import { useState } from 'react'
import { track } from '../lib/track'

const DONE_KEY = 'papairo.notifyEmail'

type Props = {
  /** Where the box was shown, saved with the email and sent with the event (e.g. "soon_build", "journey_footer"). */
  source: string
  title?: string
  button?: string
  note?: string
  done?: string
}

/** Optional "tell me when new labs open" email box. Saves to /api/subscribe (Neon). */
export function NotifyForm({
  source,
  title = 'Want an email when new labs open?',
  button = 'Notify me',
  note = 'Optional. Only Papairo news, no spam.',
  done = "📬 You're on the list. We'll email you when new labs open.",
}: Props) {
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>(() => {
    try {
      return localStorage.getItem(DONE_KEY) ? 'done' : 'idle'
    } catch {
      return 'idle'
    }
  })
  const [error, setError] = useState('')

  if (state === 'done')
    return <p className="notify-done">{done}</p>

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (state === 'sending') return
    setState('sending')
    setError('')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, source, website }),
      })
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !out.ok) throw new Error(out.error || 'Could not save that right now. Please try again later.')
      try {
        localStorage.setItem(DONE_KEY, '1')
      } catch {
        /* private mode */
      }
      track('email_signup', { source })
      setState('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setState('error')
    }
  }

  return (
    <form className="notify" onSubmit={submit}>
      <label htmlFor={`notify-${source}`}>{title}</label>
      <div className="notify-row">
        <input
          id={`notify-${source}`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn btn--primary" type="submit" disabled={state === 'sending'}>
          {state === 'sending' ? '…' : button}
        </button>
      </div>
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <input className="notify-hp" tabIndex={-1} aria-hidden="true" autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
      {error ? (
        <p className="notify-error" role="alert">{error}</p>
      ) : (
        <p className="notify-note">
          {note}{' '}
          <a className="notify-privacy" href="/privacy/" target="_blank" rel="noopener">
            How we use your email
          </a>
        </p>
      )}
    </form>
  )
}

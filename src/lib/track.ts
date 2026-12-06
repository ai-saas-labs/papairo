/**
 * One place for product analytics.
 *
 * Events go to PostHog (US Cloud) on the live site, and to any Plausible / Google Tag Manager script on the page.
 * Nothing is sent from `npm run dev` or localhost: there events are only logged to the console.
 *
 * The PostHog project token below is PostHog's write-only public key, safe to ship in the browser.
 * Set VITE_POSTHOG_KEY in Vercel to point at another project.
 */
import type { PostHog } from 'posthog-js'

type Props = Record<string, string | number | boolean | null>

type W = Window & {
  plausible?: (event: string, opts?: { props: Props }) => void
  dataLayer?: unknown[]
}

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY || 'phc_n3oDWxRnT2LvPr3QvhLExfBGdpgRJVh6vweyckJGSwZj'
const POSTHOG_HOST = 'https://us.i.posthog.com'

const isLocal = () => import.meta.env.DEV || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(window.location.hostname)

let started = false
let ph: PostHog | null = null
// Events fired while PostHog is still loading, sent once it is ready.
const queue: [string, Props][] = []

/**
 * Start PostHog once, at app load. Pageviews, session replay and error tracking come with it.
 * PostHog is loaded in its own chunk after the app, so it never slows down the first screen.
 */
export function startAnalytics() {
  if (started || isLocal()) return
  started = true
  visit()
  import('posthog-js')
    .then(({ default: posthog }) => {
      init(posthog)
      ph = posthog
      for (const [event, props] of queue.splice(0)) posthog.capture(event, props)
    })
    .catch(() => {
      /* analytics must never break the app */
    })
}

function init(posthog: PostHog) {
  try {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      defaults: '2026-08-30',
      // Every visitor gets a person, so "came back the next day" (retention) works without sign-in.
      person_profiles: 'always',
      capture_exceptions: true,
      // Session replay: never record what people type (the email box included).
      session_recording: { maskAllInputs: true },
    })
  } catch {
    /* analytics must never break the app */
  }
}

/** One `app_open` per visit, saying how many days since the last one, so returns are easy to count. */
function visit() {
  const KEY = 'papairo.lastVisit'
  const today = new Date().toISOString().slice(0, 10)
  let last: string | null = null
  try {
    last = localStorage.getItem(KEY)
    localStorage.setItem(KEY, today)
  } catch {
    /* private mode */
  }
  const days = last ? Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000) : null
  track('app_open', { first_visit: last === null, days_since_last_visit: days, returned_next_day: days === 1 })
}

export function track(event: string, props: Props = {}) {
  const w = window as W
  try {
    if (ph) ph.capture(event, props)
    else if (started && queue.length < 100) queue.push([event, props])
    w.plausible?.(event, { props })
    w.dataLayer?.push({ event, ...props })
    if (import.meta.env.DEV) console.debug('[track]', event, props)
  } catch {
    /* analytics must never break the app */
  }
}

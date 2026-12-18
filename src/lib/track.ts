/**
 * One place for product analytics.
 *
 * Events go to PostHog (US Cloud) on the live site, and to any Plausible / Google Tag Manager script on the page.
 * Nothing is sent from `npm run dev` or localhost: there events are only logged to the console.
 *
 * Consent: PostHog only loads after the visitor taps "OK" on the cookie banner (components/ConsentBanner.tsx).
 * Until then events wait in memory, in this tab only; "No thanks" throws them away and nothing is ever sent.
 * The Meta Pixel (lib/metaPixel.ts) follows the same choice, and only runs once VITE_META_PIXEL_ID is set.
 * Vercel Web Analytics (main.tsx) is separate: it uses no cookies and counts page views only.
 *
 * The PostHog project token below is PostHog's write-only public key, safe to ship in the browser.
 * Set VITE_POSTHOG_KEY in Vercel to point at another project.
 */
import type { PostHog } from 'posthog-js'
import { pixelEvent, startPixel, stopPixel } from './metaPixel'

type Props = Record<string, string | number | boolean | null>

type W = Window & {
  plausible?: (event: string, opts?: { props: Props }) => void
  dataLayer?: unknown[]
}

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY || 'phc_n3oDWxRnT2LvPr3QvhLExfBGdpgRJVh6vweyckJGSwZj'
const POSTHOG_HOST = 'https://us.i.posthog.com'

const isLocal = () => import.meta.env.DEV || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(window.location.hostname)

let started = false
let loading = false
let ph: PostHog | null = null
// Events fired before PostHog is ready (still loading, or the visitor has not chosen yet). Kept in memory only;
// sent once they say OK, dropped if they say No thanks.
const queue: [string, Props][] = []

export type Consent = 'yes' | 'no'
const CONSENT_KEY = 'papairo.consent'

/** The visitor's cookie choice, or null if they have not chosen yet. */
export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY)
    return v === 'yes' || v === 'no' ? v : null
  } catch {
    return null
  }
}

/** Save the visitor's choice from the cookie banner, and start or stop PostHog to match. */
export function setConsent(choice: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, choice)
  } catch {
    /* private mode: the choice lasts for this visit only */
  }
  if (choice === 'yes') {
    if (ph) ph.opt_in_capturing()
    else loadPostHog()
    if (started) startPixel()
  } else {
    queue.length = 0
    stopPixel()
    if (ph) {
      ph.opt_out_capturing()
      ph.stopSessionRecording()
    }
  }
}

/**
 * Start analytics once, at app load. PostHog (pageviews, session replay, error tracking) loads only once the
 * visitor has said OK, in its own chunk after the app, so it never slows down the first screen.
 */
export function startAnalytics() {
  if (started || isLocal()) return
  started = true
  visit()
  if (getConsent() === 'yes') {
    loadPostHog()
    startPixel()
  }
}

function loadPostHog() {
  if (!started || ph || loading) return
  loading = true
  import('posthog-js')
    .then(({ default: posthog }) => {
      init(posthog)
      ph = posthog
      for (const [event, props] of queue.splice(0)) posthog.capture(event, props)
    })
    .catch(() => {
      /* analytics must never break the app */
    })
    .finally(() => {
      loading = false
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
    const ok = getConsent() === 'yes'
    if (ph && ok) ph.capture(event, props)
    else if (started && getConsent() !== 'no' && queue.length < 100) queue.push([event, props])
    if (ok) {
      w.plausible?.(event, { props })
      w.dataLayer?.push({ event, ...props })
      pixelEvent(event, props)
    }
    if (import.meta.env.DEV) console.debug('[track]', event, props)
  } catch {
    /* analytics must never break the app */
  }
}

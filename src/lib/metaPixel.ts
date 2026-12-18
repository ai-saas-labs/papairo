/**
 * Meta Pixel: tells Meta (Facebook and Instagram ads) which ads bring people who finish an episode or leave an email,
 * so Meta can show the ads to more people like them, and so we can see what each ad really achieves.
 *
 * Off until both are true:
 *  - VITE_META_PIXEL_ID is set in Vercel (the Pixel ID from Meta Events Manager), and
 *  - the visitor taps OK on the cookie notice (lib/track.ts calls startPixel only then).
 * "No thanks", or resetting the choice on /privacy/, revokes it; nothing is sent from localhost or `npm run dev`.
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue: unknown[][]
  loaded: boolean
  version: string
  push: Fbq
}
type W = Window & { fbq?: Fbq; _fbq?: Fbq }

const PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || '').trim()

let on = false

/** Papairo's own events that Meta hears about. Standard names where Meta has one, so ads can optimise for them. */
const MAP: Record<string, { name: string; custom: boolean }> = {
  email_signup: { name: 'Lead', custom: false },
  episode_complete: { name: 'EpisodeComplete', custom: true },
  lab_complete: { name: 'LabComplete', custom: true },
}

export const pixelConfigured = () => /^\d{6,20}$/.test(PIXEL_ID)

/** Load the Pixel (once) and send the page view. Call only after the visitor said OK. */
export function startPixel() {
  if (!pixelConfigured()) return
  const w = window as W
  try {
    if (!w.fbq) {
      // Meta's standard loader, written out: it queues calls until fbevents.js arrives.
      const n = function (...args: unknown[]) {
        if (n.callMethod) n.callMethod(...args)
        else n.queue.push(args)
      } as Fbq
      n.push = n
      n.loaded = true
      n.version = '2.0'
      n.queue = []
      w.fbq = n
      if (!w._fbq) w._fbq = n
      const s = document.createElement('script')
      s.async = true
      s.src = 'https://connect.facebook.net/en_US/fbevents.js'
      document.head.appendChild(s)
      w.fbq('init', PIXEL_ID)
    }
    w.fbq('consent', 'grant')
    if (!on) w.fbq('track', 'PageView')
    on = true
  } catch {
    /* ads measurement must never break the app */
  }
}

/** The visitor said No thanks: stop sending, even if the Pixel was already loaded this visit. */
export function stopPixel() {
  on = false
  try {
    ;(window as W).fbq?.('consent', 'revoke')
  } catch {
    /* ignore */
  }
}

/** Forward one of Papairo's events to Meta, if it is one Meta needs. Replays never count. */
export function pixelEvent(event: string, props: Record<string, unknown>) {
  const m = MAP[event]
  const w = window as W
  if (!on || !m || !w.fbq || props.replay === true) return
  try {
    const params: Record<string, unknown> = {}
    for (const k of ['episode', 'lab', 'source']) if (props[k] != null) params[k] = props[k]
    w.fbq(m.custom ? 'trackCustom' : 'track', m.name, params)
  } catch {
    /* ignore */
  }
}

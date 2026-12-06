/**
 * One place for product analytics. Nothing is sent anywhere by default.
 * To see real numbers, add an analytics script (Plausible, PostHog, Google Tag Manager…) to index.html:
 * events are forwarded to whichever of those is on the page.
 */
type Props = Record<string, string | number | boolean | null>

type W = Window & {
  plausible?: (event: string, opts?: { props: Props }) => void
  posthog?: { capture: (event: string, props?: Props) => void }
  dataLayer?: unknown[]
}

export function track(event: string, props: Props = {}) {
  const w = window as W
  try {
    w.plausible?.(event, { props })
    w.posthog?.capture(event, props)
    w.dataLayer?.push({ event, ...props })
    if (import.meta.env.DEV) console.debug('[track]', event, props)
  } catch {
    /* analytics must never break the app */
  }
}

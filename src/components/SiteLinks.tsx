import { track } from '../lib/track'

export const FEEDBACK_EMAIL = 'founder@kagithatechnologies.in'
const FEEDBACK_HREF = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent('Papairo feedback')}`

/** Small footer links: feedback (opens an email), privacy and terms. */
export function SiteLinks({ where }: { where: string }) {
  return (
    <p className="foot-note site-links">
      <a className="notify-privacy" href={FEEDBACK_HREF} onClick={() => track('feedback_click', { where })}>
        💬 Send feedback
      </a>
      <span aria-hidden="true"> · </span>
      <a className="notify-privacy" href="/privacy/" target="_blank" rel="noopener">
        Privacy
      </a>
      <span aria-hidden="true"> · </span>
      <a className="notify-privacy" href="/terms/" target="_blank" rel="noopener">
        Terms
      </a>
    </p>
  )
}

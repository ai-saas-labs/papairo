import { useState } from 'react'
import { getConsent, setConsent, type Consent } from '../lib/track'

/**
 * The cookie notice. Shown until the visitor picks OK or No thanks; the choice is kept in this browser.
 * Nothing is recorded before OK (see lib/track.ts). /privacy explains it and can reset the choice.
 */
export function ConsentBanner() {
  const [open, setOpen] = useState(() => getConsent() === null)
  if (!open) return null

  const choose = (c: Consent) => {
    setConsent(c)
    setOpen(false)
  }

  return (
    <div className="consent" role="dialog" aria-modal="false" aria-labelledby="consent-title" aria-describedby="consent-text">
      <p className="consent-text">
        <strong id="consent-title">🍪 Can we see how you use Papairo?</strong>{' '}
        <span id="consent-text">
          With your OK, we use cookies to count visits, record taps and clicks, and see which of our ads work, so we can fix confusing parts. We never see
          what you type. <a href="/privacy/" target="_blank" rel="noopener">Privacy</a>
        </span>
      </p>
      <div className="consent-buttons">
        <button type="button" className="btn btn--ghost" onClick={() => choose('no')}>
          No thanks
        </button>
        <button type="button" className="btn btn--primary" onClick={() => choose('yes')}>
          OK
        </button>
      </div>
    </div>
  )
}

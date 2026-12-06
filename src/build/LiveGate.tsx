import type { ReactNode } from 'react'
import { useLive } from './live'

/**
 * Wraps a step that needs the live model. When the site has no model switched on, it says so plainly
 * instead of faking an answer.
 */
export function LiveGate({ children, what }: { children: ReactNode; what: string }) {
  const live = useLive()
  if (live.status === 'checking') return <p className="lab-note">Checking the live model…</p>
  if (live.status === 'off')
    return (
      <div className="gate gate--off">
        <p className="gate-what">
          ⚡ <strong>This step needs a live AI model</strong>
        </p>
        <p>
          {what} It is not switched on for this site yet, and Papi will not fake an answer. Everything else in this lab works, and this step lights up as soon
          as it is connected.
        </p>
      </div>
    )
  return <>{children}</>
}

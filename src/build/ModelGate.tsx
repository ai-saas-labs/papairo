import { useState, type ReactNode } from 'react'
import { mb, type Progress } from './local'

type Props = {
  /** e.g. "SmolLM2, a 135-million-parameter language model" */
  what: string
  size: string
  load: (onProgress: (p: Progress) => void) => Promise<unknown>
  ready: boolean
  onReady: () => void
  children?: ReactNode
}

/** Asks before downloading a real model, shows the download honestly, and explains failures. */
export function ModelGate({ what, size, load, ready, onReady, children }: Props) {
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [p, setP] = useState<Progress>({ loaded: 0, total: 0 })
  const [err, setErr] = useState('')
  if (ready) return null
  const start = async () => {
    setState('loading')
    try {
      await load(setP)
      onReady()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
      setState('error')
    }
  }
  return (
    <div className="gate">
      <p className="gate-what">
        📦 <strong>{what}</strong>
      </p>
      {children}
      {state === 'idle' && (
        <button className="btn btn--gold btn--xl" onClick={start}>
          Download to my browser ({size})
        </button>
      )}
      {state === 'loading' && (
        <div className="gate-progress" role="progressbar" aria-valuemin={0} aria-valuemax={p.total || 1} aria-valuenow={p.loaded}>
          <div className="meter">
            <div className="meter-fill" style={{ width: `${p.total ? (p.loaded / p.total) * 100 : 4}%` }} />
            <span className="meter-label">{p.total ? `${mb(p.loaded)} of ${mb(p.total)}` : 'Starting…'}</span>
          </div>
          <small>Downloads once, then your browser keeps it. It runs on your device, nothing you type is sent anywhere.</small>
        </div>
      )}
      {state === 'error' && (
        <div className="gate-error">
          <p>The model could not download: {err}. A school or office network sometimes blocks huggingface.co.</p>
          <button className="btn btn--ghost" onClick={start}>
            Try again
          </button>
        </div>
      )}
    </div>
  )
}

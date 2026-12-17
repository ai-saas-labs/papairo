import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Pose } from '../content/types'
import { Papi } from '../components/Papi'
import { track } from '../lib/track'
import type { LabMeta } from './labs'

export type StepDef = { id: string; chapter: number }

/** Walks a lab one small step at a time, and reports each step so we can see where people get stuck. */
export function useSteps<T extends StepDef>(labId: string, steps: readonly T[]) {
  const [i, setI] = useState(0)
  const step = steps[i]
  useEffect(() => {
    track('lab_step', { lab: labId, step: step.id, n: i + 1, of: steps.length })
  }, [labId, step.id, i, steps.length])
  const info = useMemo(() => {
    const inChapter = steps.filter((s) => s.chapter === step.chapter)
    return { at: inChapter.indexOf(step) + 1, of: inChapter.length }
  }, [steps, step])
  return { i, step, id: step.id as T['id'], last: i === steps.length - 1, next: () => setI((n) => Math.min(n + 1, steps.length - 1)), ...info }
}

type Props = {
  lab: LabMeta
  chapters: string[]
  chapter: number
  /** Where we are inside the chapter, for the progress bar. */
  at: number
  of: number
  /** A key that changes with every step, so each step slides in fresh. */
  stepKey: string
  pose: Pose
  /** What Papi says. Keep it to one or two short sentences. */
  say: ReactNode
  /** The one thing to do now. Hidden once it is done. */
  task?: ReactNode
  /** Shown when the step is done: what just happened, and what it means. */
  win?: ReactNode
  /** The icon beside `win`. Defaults to a party popper. */
  winIcon?: string
  /** Shown instead of `win` after a slip, in a gentle "try again" tone. */
  oops?: ReactNode
  ready: boolean
  cta?: string
  onNext: () => void
  onExit: () => void
  children?: ReactNode
}

/**
 * The frame every open lab shares. One step on screen at a time:
 * Papi says one thing, a gold banner gives the one action, and Continue only appears once you have done it.
 */
export function LabShell({ lab, chapters, chapter, at, of, stepKey, pose, say, task, win, winIcon, oops, ready, cta, onNext, onExit, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === 'Escape') onExit()
      else if (e.key === 'Enter' && ready && !['BUTTON', 'TEXTAREA', 'INPUT'].includes(el.tagName)) onNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit, onNext, ready])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [stepKey])

  const tone = ready ? (win ? 'good' : '') : oops ? 'try' : ''
  return (
    <div className="screen lab lab2">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onExit} aria-label="Leave the lab">
          ✕
        </button>
        <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={chapters.length} aria-valuenow={chapter + 1} aria-label={`Part ${chapter + 1} of ${chapters.length}: ${chapters[chapter]}`}>
          {chapters.map((_, c) => (
            <span key={c} className="step step--fill">
              <i style={{ width: `${c < chapter ? 100 : c === chapter ? ((at - (ready ? 0 : 0.5)) / of) * 100 : 0}%` }} />
            </span>
          ))}
        </div>
        <span className="lab-chip">
          {lab.emoji} Lab {lab.number}
        </span>
      </header>

      <p className="lesson-title">
        {chapter + 1} of {chapters.length} · {chapters[chapter]}
      </p>

      <div className="say" key={`say-${stepKey}-${typeof say === 'string' ? say : ''}`}>
        <Papi pose={pose} size={72} motion="none" />
        <div className="say-text">{say}</div>
      </div>

      {task && !ready && (
        <p className="task" key={`task-${stepKey}`}>
          <span className="task-hand" aria-hidden>
            👉
          </span>
          <span>{task}</span>
        </p>
      )}

      <main className="lab-work lab-work--v2" key={stepKey}>
        {children}
      </main>

      {(ready || oops) && (
        <footer className={`lesson-foot ${tone ? `tone-${tone}` : ''}`}>
          {ready && win ? (
            <div className="feedback" role="status" key="win">
              <span className="feedback-icon">{winIcon ?? '🎉'}</span>
              <p>{win}</p>
            </div>
          ) : !ready && oops ? (
            <div className="feedback feedback--solo" role="status" key={`oops-${typeof oops === 'string' ? oops : ''}`}>
              <span className="feedback-icon">🤔</span>
              <p>{oops}</p>
            </div>
          ) : null}
          {ready && (
            <button className="btn btn--xl btn--primary pulse-once" onClick={onNext} autoFocus={false}>
              {cta ?? 'Continue'}
            </button>
          )}
        </footer>
      )}
    </div>
  )
}

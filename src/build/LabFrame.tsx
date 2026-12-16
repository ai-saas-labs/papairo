import { useEffect, type ReactNode } from 'react'
import type { Pose } from '../content/types'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'
import { RUNS_ON, type LabMeta } from './labs'

export type Coach = { pose: Pose; text: string }

type Props = {
  lab: LabMeta
  stages: string[]
  stage: number
  coach: Coach
  /** What the learner should do now. Shown until the stage's goal is met. */
  goal: string
  ready: boolean
  onNext: () => void
  onExit: () => void
  children: ReactNode
}

/** The frame every lab shares: stage dots, Papi coaching, the work area, and a Next that only opens once you have done the thing. */
export function LabFrame({ lab, stages, stage, coach, goal, ready, onNext, onExit, children }: Props) {
  const last = stage === stages.length - 1
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])

  return (
    <div className="screen lab">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onExit} aria-label="Leave the lab">
          ✕
        </button>
        <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={stages.length} aria-valuenow={stage + 1} aria-label={`Step ${stage + 1} of ${stages.length}`}>
          {stages.map((_, i) => (
            <span key={i} className={`step ${i < stage ? 'done' : i === stage ? 'now' : ''}`} />
          ))}
        </div>
        <span className="lab-chip">
          {lab.emoji} Lab {lab.number}
        </span>
      </header>

      <p className="lesson-title">
        Step {stage + 1} of {stages.length} · {stages[stage]}
      </p>

      <div className="lab-coach" key={coach.text}>
        <Papi pose={coach.pose} size={64} motion="none" />
        <p className="lab-coach-text">{coach.text}</p>
      </div>

      <main className="lab-work" key={stage}>
        {children}
      </main>

      <footer className={`lesson-foot ${ready ? 'tone-good' : ''}`}>
        {!ready && (
          <p className="lab-goal">
            <span aria-hidden>👉</span> {goal}
          </p>
        )}
        <button className={`btn btn--xl ${ready ? 'btn--primary pulse-once' : 'btn--disabled'}`} onClick={onNext} disabled={!ready}>
          {ready ? (last ? 'Finish the build ✨' : 'Next step →') : 'Your turn 👆'}
        </button>
      </footer>
    </div>
  )
}

/** The screen before a lab: the question it answers, the idea to hold on to, and what you will do. */
export function LabBrief({ lab, onStart, onExit }: { lab: LabMeta; onStart: () => void; onExit: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])
  const b = lab.brief!
  const r = RUNS_ON[lab.runsOn]
  return (
    <div className="screen lab brief-screen">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onExit} aria-label="Back to Build">
          ✕
        </button>
        <span className="prelab-kicker">
          Lab {lab.number} · {lab.pairs}
        </span>
        <span className="lab-chip">⏱️ {lab.minutes} min</span>
      </header>

      <main className="prelab">
        <div className="prelab-hero">
          <Papi pose={lab.pose} size={104} motion="pop" />
          <div>
            <p className="prelab-label">The question</p>
            <h1>{b.question}</h1>
          </div>
        </div>

        <section className="prelab-idea">
          <p className="prelab-label">💡 The idea in one breath</p>
          <p>{b.idea}</p>
        </section>

        <section>
          <p className="prelab-label">What you will do</p>
          <ol className="prelab-steps">
            {b.steps.map((s, i) => (
              <li key={s.text} style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
                <span aria-hidden>{s.emoji}</span>
                {s.text}
              </li>
            ))}
          </ol>
        </section>

        <p className="prelab-watch">
          <span aria-hidden>👀</span> {b.watch}
        </p>
        <p className="prelab-runs">
          {r.icon} {r.long}
        </p>
      </main>

      <footer className="lesson-foot">
        <button className="btn btn--xl btn--primary" onClick={onStart} autoFocus>
          Start the lab →
        </button>
      </footer>
    </div>
  )
}

/** The end of a lab: what you built, in your own numbers. */
export function LabDone({ lab, facts, xp, onBack, backLabel = 'Back to Build 🛠️' }: { lab: LabMeta; facts: string[]; xp: number; onBack: () => void; backLabel?: string }) {
  return (
    <div className="screen lab-done">
      <Confetti />
      <Papi pose="level-up" size={180} motion="jump" animated />
      <p className="lab-done-kicker">Lab {lab.number} complete</p>
      <h1>You built it!</h1>
      <p className="lab-done-sub">You {lab.built}.</p>
      <ul className="lab-facts">
        {facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {lab.terms && (
        <>
          <p className="lab-terms-title">Words you now own</p>
          <div className="lab-terms">
            {lab.terms.map((t, i) => (
              <span key={t} style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                {t}
              </span>
            ))}
          </div>
        </>
      )}
      {xp > 0 && <p className="lab-done-xp">⭐ +{xp} XP</p>}
      <button className="btn btn--primary btn--xl" onClick={onBack} autoFocus>
        {backLabel}
      </button>
    </div>
  )
}

/** A small "how it works" fold-out. Every lab has a few, so the curious can see the real mechanics. */
export function UnderTheHood({ title = 'Under the hood', children }: { title?: string; children: ReactNode }) {
  return (
    <details className="hood">
      <summary>🔍 {title}</summary>
      <div className="hood-body">{children}</div>
    </details>
  )
}

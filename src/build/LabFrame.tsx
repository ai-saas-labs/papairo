import { useEffect } from 'react'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'
import { RUNS_ON, labById, type LabMeta } from './labs'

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
            <p className="prelab-label">
              {lab.tier === 'pro' ? '✨ Pro lab' : '🆓 Free lab'} · {lab.title}
            </p>
            <h1>{lab.tagline}</h1>
          </div>
        </div>

        <section className="prelab-idea">
          <p className="prelab-label">🎓 What you will learn</p>
          <p>{b.learn}</p>
        </section>

        <ol className="prelab-flow">
          {[
            { tag: 'Before', emoji: '👀', text: b.before },
            { tag: 'You build', emoji: '🛠️', text: b.build },
            { tag: 'After', emoji: '✨', text: b.after },
          ].map((s, i) => (
            <li key={s.tag} className={`prelab-flow-${i}`} style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
              <span className="prelab-flow-tag">
                <span aria-hidden>{s.emoji}</span> {s.tag}
              </span>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>

        <p className={`prelab-runs prelab-runs--${lab.runsOn}`}>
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
export function LabDone({ lab, facts, xp, onBack, onOpenLab, backLabel = 'Back to Build 🛠️' }: { lab: LabMeta; facts: string[]; xp: number; onBack: () => void; onOpenLab?: (id: string) => void; backLabel?: string }) {
  const pro = lab.pro ? labById(lab.pro.lab) : null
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
      {pro && lab.pro && (
        <button className="pro-next" onClick={() => onOpenLab?.(pro.id)}>
          <span className="pro-next-tag">✨ Next, in Pro · with a live AI</span>
          <span className="pro-next-title">
            {pro.emoji} {pro.title}
          </span>
          <span className="pro-next-line">{lab.pro.line}</span>
          <span className="pro-next-go">Take a look →</span>
        </button>
      )}
      <button className={`btn btn--xl ${pro ? 'btn--ghost lab-done-back' : 'btn--primary'}`} onClick={onBack} autoFocus={!pro}>
        {backLabel}
      </button>
    </div>
  )
}

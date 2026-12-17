import { useState } from 'react'
import { Papi } from '../components/Papi'
import { Sheet } from '../components/Sheet'
import { NotifyForm } from '../components/NotifyForm'
import { Logo } from '../components/Logo'
import { liveStreak, type Progress } from '../state/progress'
import { LABS, OPEN_LABS, RUNS_ON, type LabMeta } from './labs'

type Props = {
  progress: Progress
  onOpen: (id: string) => void
  onLearn: () => void
  onMaster: () => void
  /** Someone tapped a lab that is coming soon and said they want it. */
  onWant: (labId: string) => void
}

export function BuildHub({ progress, onOpen, onLearn, onMaster, onWant }: Props) {
  const [soon, setSoon] = useState<LabMeta | null>(null)
  const [wanted, setWanted] = useState<string[]>([])
  const done = progress.labsDone.filter((id) => OPEN_LABS.some((l) => l.id === id)).length
  return (
    <div className="screen journey build-hub">
      <header className="topbar">
        <Logo size={24} />
        <div className="stats">
          <span className={`stat ${liveStreak(progress) === 0 ? 'stat--off' : ''}`}>🔥 {liveStreak(progress)}</span>
          <span className="stat">⭐ {progress.xp}</span>
        </div>
      </header>

      <nav className="modes" aria-label="Papairo modes">
        <button className="mode" onClick={onLearn}>📖 Learn</button>
        <button className="mode mode--on" aria-current="page">🛠️ Build</button>
        <button className="mode" onClick={onMaster}>🏆 Master <span className="mode-new">new</span></button>
      </nav>

      <section className="hero hero--build">
        <div className="hero-text">
          <p className="hero-hi">Build what you learn</p>
          <p className="hero-level">You build it, then you see it work. Every lab teaches one idea by doing.</p>
          <div className="part-progress" role="progressbar" aria-valuemin={0} aria-valuemax={OPEN_LABS.length} aria-valuenow={done} aria-label="Labs finished">
            <div className="part-progress-fill" style={{ width: `${(done / OPEN_LABS.length) * 100}%` }} />
          </div>
          <p className="hero-sub">
            {done} of {OPEN_LABS.length} labs built
          </p>
        </div>
        <Papi pose="building" size={108} />
      </section>

      {(['free', 'pro'] as const).map((tier) => (
        <section key={tier} className={`lab-group lab-group--${tier}`}>
          <h2 className="lab-group-title">
            {tier === 'free' ? '🆓 Free labs' : '✨ Pro labs'}
            <small>{tier === 'free' ? 'Real AI that runs in your browser' : 'You work with a live AI model'}</small>
          </h2>
          <ol className="lab-list">
            {LABS.filter((l) => l.tier === tier).map((lab) => {
              const finished = progress.labsDone.includes(lab.id)
              const r = RUNS_ON[lab.runsOn]
              return (
                <li key={lab.id}>
                  <button
                    className={`lab-card ${finished ? 'lab-card--done' : ''} ${lab.soon ? 'lab-card--soon' : ''} ${tier === 'pro' ? 'lab-card--pro' : ''}`}
                    onClick={() => (lab.soon ? setSoon(lab) : onOpen(lab.id))}
                    aria-label={lab.soon ? `Lab ${lab.number}: ${lab.title} (coming soon)` : undefined}
                  >
                    <span className="lab-card-emoji">{lab.soon ? '🔒' : finished ? '⭐' : lab.emoji}</span>
                    <span className="lab-card-text">
                      <small>
                        Lab {lab.number} · {lab.pairs}
                        {!lab.soon && lab.minutes ? ` · ${lab.minutes} min` : ''}
                      </small>
                      <strong>{lab.title}</strong>
                      <em>{lab.tagline}</em>
                      {lab.brief && <span className="lab-card-learn">🎓 {lab.brief.learn}</span>}
                      {lab.soon ? (
                        <span className="runs-on runs-on--soon">⏳ Coming soon</span>
                      ) : (
                        <span className={`runs-on runs-on--${lab.runsOn}`} title={r.long}>
                          {r.icon} {r.label}
                        </span>
                      )}
                    </span>
                    {!lab.soon && (
                      <span className="continue-go" aria-hidden>
                        ▶
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
      <footer className="foot">
        <NotifyForm source="build_footer" />
        <p className="foot-note">Free labs run on your device: your camera, voice and writing never leave it. Pro labs talk to a live AI model (Claude, by Anthropic), and always show you exactly what is sent.</p>
      </footer>
      {soon && (
        <Sheet onClose={() => setSoon(null)} label={`${soon.title} is coming soon`}>
          <div className="peek">
            <span className="peek-emoji">{soon.emoji}</span>
            <small>Lab {soon.number} · coming soon</small>
            <h2>{soon.title}</h2>
            <p>{soon.tagline}</p>
            {wanted.includes(soon.id) ? (
              <>
                <p className="peek-thanks">Thanks! Your vote is counted 💜</p>
                <NotifyForm source={`soon_lab_${soon.id}`} title="Want an email when it opens?" />
              </>
            ) : (
              <button
                className="btn btn--gold btn--xl"
                onClick={() => {
                  onWant(soon.id)
                  setWanted((w) => [...w, soon.id])
                }}
              >
                👍 I want this lab
              </button>
            )}
            <button className="btn-link" onClick={() => setSoon(null)}>
              Back to building
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

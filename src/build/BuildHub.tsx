import { SideNav } from '../components/SideNav'
import { useState } from 'react'
import { Papi } from '../components/Papi'
import { Sheet } from '../components/Sheet'
import { NotifyForm } from '../components/NotifyForm'
import { SiteLinks } from '../components/SiteLinks'
import { Logo } from '../components/Logo'
import { liveStreak, type Progress } from '../state/progress'
import { LABS, OPEN_LABS, RUNS_ON, type LabMeta } from './labs'
import { PRO_LOCKED } from '../release'

type Props = {
  progress: Progress
  onOpen: (id: string) => void
  onLearn: () => void
  onMaster: () => void
  /** Someone opened a lab that is coming soon. */
  onWant: (labId: string) => void
  /** Open with this coming-soon lab's sheet showing (e.g. from a "Next, in Pro" link). */
  peek?: string
}

export function BuildHub({ progress, onOpen, onLearn, onMaster, onWant, peek }: Props) {
  const [soon, setSoon] = useState<LabMeta | null>(() => LABS.find((l) => l.id === peek && l.soon) ?? null)
  const look = (lab: LabMeta) => {
    onWant(lab.id)
    setSoon(lab)
  }
  const done = progress.labsDone.filter((id) => OPEN_LABS.some((l) => l.id === id)).length
  return (
    <div className="screen journey build-hub">
      <SideNav active="build" progress={progress} onLearn={onLearn} onMaster={onMaster} />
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
            <small>{tier === 'free' ? 'Real AI that runs in your browser' : PRO_LOCKED ? 'Coming soon · tap one to see what you will build' : 'You work with a live AI model'}</small>
          </h2>
          <ol className="lab-list">
            {LABS.filter((l) => l.tier === tier).map((lab) => {
              const finished = progress.labsDone.includes(lab.id)
              const r = RUNS_ON[lab.runsOn]
              return (
                <li key={lab.id}>
                  <button
                    className={`lab-card ${finished ? 'lab-card--done' : ''} ${lab.soon ? 'lab-card--soon' : ''} ${tier === 'pro' ? 'lab-card--pro' : ''}`}
                    onClick={() => (lab.soon ? look(lab) : onOpen(lab.id))}
                    aria-label={lab.soon ? `Lab ${lab.number}: ${lab.title} (coming soon)` : undefined}
                  >
                    <span className="lab-card-emoji">
                      {finished && !lab.soon ? '⭐' : lab.emoji}
                      {lab.soon && <span className="lab-card-lock" aria-hidden>🔒</span>}
                    </span>
                    <span className="lab-card-text">
                      <small>
                        Lab {lab.number} · {lab.pairs}
                        {lab.minutes ? ` · ${lab.minutes} min` : ''}
                      </small>
                      <strong>{lab.title}</strong>
                      <em>{lab.tagline}</em>
                      {lab.brief && <span className="lab-card-learn">🎓 {lab.brief.learn}</span>}
                      <span className="lab-card-tags">
                        <span className={`runs-on runs-on--${lab.runsOn}`} title={r.long}>
                          {r.icon} {r.label}
                        </span>
                        {lab.soon && <span className="runs-on runs-on--soon">⏳ Coming soon</span>}
                      </span>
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
        <SiteLinks where="build" />
      </footer>
      {soon && (
        <Sheet onClose={() => setSoon(null)} label={`${soon.title} is coming soon`}>
          <div className="peek peek--lab">
            <span className="peek-emoji">{soon.emoji}</span>
            <small>
              Lab {soon.number} · {soon.tier === 'pro' ? '✨ Pro' : 'Free'} · coming soon
            </small>
            <h2>{soon.title}</h2>
            <p>{soon.tagline}</p>
            {soon.brief && (
              <ul className="peek-steps">
                <li>
                  <b>🎓 You learn</b> {soon.brief.learn}
                </li>
                <li>
                  <b>👀 Before</b> {soon.brief.before}
                </li>
                <li>
                  <b>🛠️ You build</b> {soon.brief.build}
                </li>
                <li>
                  <b>✅ After</b> {soon.brief.after}
                </li>
              </ul>
            )}
            <p className="peek-soon">🔒 This lab is not open yet. Leave your email and we will tell you the day it opens.</p>
            <NotifyForm
              source={`soon_lab_${soon.id}`}
              title="Email me when it opens"
              done="📬 You're on the list. We'll email you when the Pro labs open."
            />
            <button className="btn-link" onClick={() => setSoon(null)}>
              Back to building
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

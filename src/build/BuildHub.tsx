import { useState } from 'react'
import { Papi } from '../components/Papi'
import { Sheet } from '../components/Sheet'
import { Logo } from '../components/Logo'
import { liveStreak, type Progress } from '../state/progress'
import { LABS, RUNS_ON } from './labs'
import { useLive } from './live'

type Props = {
  progress: Progress
  onOpen: (id: string) => void
  onLearn: () => void
  onMaster: () => void
}

export function BuildHub({ progress, onOpen, onLearn, onMaster }: Props) {
  const live = useLive()
  const [master, setMaster] = useState(false)
  const done = progress.labsDone.length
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
        <button className="mode" onClick={() => (setMaster(true), onMaster())}>🏆 Master <span>soon</span></button>
      </nav>

      <section className="hero hero--build">
        <div className="hero-text">
          <p className="hero-hi">Build what you learn</p>
          <p className="hero-level">Six hands-on labs. You do the work, and Papi shows you every number.</p>
          <div className="part-progress" role="progressbar" aria-valuemin={0} aria-valuemax={LABS.length} aria-valuenow={done} aria-label="Labs finished">
            <div className="part-progress-fill" style={{ width: `${(done / LABS.length) * 100}%` }} />
          </div>
          <p className="hero-sub">
            {done} of {LABS.length} labs built
          </p>
        </div>
        <Papi pose="building" size={108} />
      </section>

      <ol className="lab-list">
        {LABS.map((lab) => {
          const finished = progress.labsDone.includes(lab.id)
          const r = RUNS_ON[lab.runsOn]
          const off = lab.runsOn === 'live' && live.status === 'off'
          return (
            <li key={lab.id}>
              <button className={`lab-card ${finished ? 'lab-card--done' : ''}`} onClick={() => onOpen(lab.id)}>
                <span className="lab-card-emoji">{finished ? '⭐' : lab.emoji}</span>
                <span className="lab-card-text">
                  <small>
                    Lab {lab.number} · {lab.pairs}
                  </small>
                  <strong>{lab.title}</strong>
                  <em>{lab.tagline}</em>
                  <span className={`runs-on runs-on--${lab.runsOn}`} title={r.long}>
                    {r.icon} {off ? 'Live AI · coming soon' : r.label}
                  </span>
                </span>
                <span className="continue-go" aria-hidden>
                  ▶
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <footer className="foot">
        <p className="foot-note">Labs 1 and 2 run fully on your device. Labs 3 and 5 download a small open model once. Labs 4 and 6 talk to a live AI model.</p>
      </footer>
      {master && (
        <Sheet onClose={() => setMaster(false)} label="Master is on the way">
          <div className="peek">
            <Papi pose="graduation" size={130} motion="pop" />
            <h2>Master is on the way</h2>
            <p>Challenges, deeper dives and certificates you can share, for when the basics feel easy.</p>
            <button className="btn-link" onClick={() => setMaster(false)}>
              Back to building
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

import { SideNav } from '../components/SideNav'
import { useState } from 'react'
import { Papi } from '../components/Papi'
import { Sheet } from '../components/Sheet'
import { Logo } from '../components/Logo'
import { NotifyForm } from '../components/NotifyForm'
import { parts } from '../content'
import { liveStreak, type Progress } from '../state/progress'
import { BOSSES, BELTS, HEARTS, beltFor, type Boss } from './bosses'
import { PassportCard } from './Passport'
import { DeepSection } from './DeepDives'
import { TRACKS, deepById } from './deepdives'

type Props = {
  progress: Progress
  onOpen: (bossId: string) => void
  onPassport: () => void
  onTrack: (trackId: string) => void
  onDeep: (episodeId: string) => void
  onLearn: () => void
  onBuild: () => void
  /** Someone tapped a Master feature that is not built yet and said they want it. */
  onWant: (feature: string) => void
  /**
   * Master is paid and not released on the live site yet (see src/release.ts). Everything still shows, so people can
   * see what is coming, but every tap opens "we'll email you when Master opens" instead of the feature.
   */
  locked?: boolean
}

/** What a locked tap was on, for the "coming soon" sheet. */
type Peek = { id: string; emoji: string; kind: string; title: string; text: string }

const NEXT_UP = [
  { id: 'ask_papi', emoji: '🦉', title: 'Ask Papi', text: 'Stuck on an idea? Ask Papi anything about what you learned, in plain words.' },
]

export function Stars({ n, of = HEARTS }: { n: number; of?: number }) {
  return (
    <span className="boss-stars" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < n ? 'on' : ''}>★</i>
      ))}
    </span>
  )
}

export function MasterHub({ progress, onOpen: playBoss, onPassport: openPassport, onTrack: openTrack, onDeep: playDeep, onLearn, onBuild, onWant, locked: masterLocked = false }: Props) {
  const [locked, setLocked] = useState<Boss | null>(null)
  const [peek, setPeek] = useState<Peek | null>(null)
  const look = (p: Peek) => {
    onWant(p.id)
    setPeek(p)
  }
  const onOpen = (id: string) => {
    const b = BOSSES.find((x) => x.id === id)!
    if (!masterLocked) return playBoss(id)
    look({ id: `boss_${id}`, emoji: b.emoji, kind: `Boss round · Part ${partFor(b).number}`, title: b.title, text: `You are the ${b.role}. A real job scenario that tests everything in “${partFor(b).title}”. ${HEARTS} hearts, no second tries.` })
  }
  const onPassport = () =>
    masterLocked
      ? look({ id: 'passport', emoji: '🛂', kind: 'AI Passport', title: 'Your AI Passport and certificate', text: 'Collect a stamp for every part you finish, every lab you build and every boss you beat. Then get a certificate with your name on it, ready to share.' })
      : openPassport()
  const onTrack = (id: string) => {
    const t = TRACKS.find((x) => x.id === id)
    if (!masterLocked || !t) return openTrack(id)
    look({ id: `track_${id}`, emoji: t.emoji, kind: 'Deep dives', title: t.title, text: `${t.blurb} ${t.topics.length} short episodes that go further than Learn.` })
  }
  const onDeep = (id: string) => {
    if (!masterLocked) return playDeep(id)
    const ep = deepById(id)!
    look({ id: `deep_${id}`, emoji: '🤿', kind: 'Deep dive', title: ep.title, text: ep.tagline })
  }
  const [soon, setSoon] = useState<(typeof NEXT_UP)[number] | null>(null)
  const [wanted, setWanted] = useState<string[]>([])

  const cleared = BOSSES.filter((b) => progress.bossStars[b.id]).length
  const stars = BOSSES.reduce((s, b) => s + (progress.bossStars[b.id] ?? 0), 0)
  const belt = beltFor(cleared)
  const nextBelt = BELTS.find((b) => b.at > cleared)

  const partFor = (b: Boss) => parts.find((p) => p.id === b.partId)!
  const partLeft = (b: Boss) => partFor(b).episodes.filter((e) => !progress.completed.includes(e.id)).length

  return (
    <div className="screen journey master-hub master">
      <SideNav active="master" progress={progress} onLearn={onLearn} onBuild={onBuild} />
      <header className="topbar">
        <Logo size={24} onDark />
        <div className="stats">
          <span className={`stat ${liveStreak(progress) === 0 ? 'stat--off' : ''}`}>🔥 {liveStreak(progress)}</span>
          <span className="stat">⭐ {progress.xp}</span>
        </div>
      </header>

      <nav className="modes" aria-label="Papairo modes">
        <button className="mode" onClick={onLearn}>📖 Learn</button>
        <button className="mode" onClick={onBuild}>🛠️ Build</button>
        <button className="mode mode--on" aria-current="page">🏆 Master</button>
      </nav>

      <section className="hero hero--master">
        <div className="hero-text">
          <p className="hero-hi">Master</p>
          <p className="hero-level">
            Prove what you know, collect stamps, earn your certificate. Belt: <strong>{belt.name}</strong>
          </p>
          <div className="belt-track" role="progressbar" aria-valuemin={0} aria-valuemax={BOSSES.length} aria-valuenow={cleared} aria-label="Boss rounds cleared">
            {BOSSES.map((b, i) => (
              <span key={b.id} style={{ background: i < cleared ? BELTS[i + 1].color : undefined }} />
            ))}
          </div>
          <p className="hero-sub">
            {cleared} of {BOSSES.length} cleared · ★ {stars} of {BOSSES.length * HEARTS}
            {nextBelt ? ` · next: ${nextBelt.name}` : ' · every belt earned'}
          </p>
        </div>
        <div className="belt-badge" style={{ background: belt.color, color: belt.ink }} aria-hidden>
          <Papi pose="graduation" size={92} />
        </div>
      </section>

      {masterLocked && (
        <div className="master-preview">
          <span aria-hidden>🔒</span>
          <p>
            <strong className="foil-text">Master opens soon.</strong> Look around: this is what is coming. Tap anything to get an email the day it opens.
          </p>
        </div>
      )}

      <DeepSection progress={progress} onTrack={onTrack} onPlay={onDeep} />

      <h2 className="master-h">Your AI Passport</h2>
      <PassportCard progress={progress} onOpen={onPassport} />

      <h2 className="master-h">Boss rounds</h2>
      <p className="master-sub">One per Learn part. {HEARTS} hearts, no second tries. Hearts left become stars.</p>

      <ol className="lab-list boss-list">
        {BOSSES.map((b) => {
          const part = partFor(b)
          const best = progress.bossStars[b.id] ?? 0
          const left = partLeft(b)
          const ready = left === 0
          return (
            <li key={b.id}>
              <button
                className={`lab-card boss-card ${best ? 'boss-card--done' : ''} ${ready ? '' : 'boss-card--early'}`}
                onClick={() => (masterLocked || ready || best ? onOpen(b.id) : setLocked(b))}
              >
                <span className="lab-card-emoji">{b.emoji}</span>
                <span className="lab-card-text">
                  <small>
                    Part {part.number} · {part.title}
                  </small>
                  <strong>{b.title}</strong>
                  <em>You are the {b.role}.</em>
                  {best ? (
                    <Stars n={best} />
                  ) : ready ? (
                    <span className="boss-tag boss-tag--ready">⚔️ Ready to play</span>
                  ) : (
                    <span className="boss-tag">
                      📖 Part {part.number} first · {left} to go
                    </span>
                  )}
                </span>
                <span className="continue-go" aria-hidden>
                  ▶
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <h2 className="master-h">Coming to Master</h2>
      <ul className="lab-list boss-list">
        {NEXT_UP.map((f) => (
          <li key={f.id}>
            <button className="lab-card boss-card boss-card--soon" onClick={() => setSoon(f)}>
              <span className="lab-card-emoji">{f.emoji}</span>
              <span className="lab-card-text">
                <strong>{f.title}</strong>
                <em>{f.text}</em>
                <span className="boss-tag">⏳ Coming soon</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {locked && (
        <Sheet onClose={() => setLocked(null)} label={`${locked.title}: best after Part ${partFor(locked).number}`}>
          <div className="peek">
            <span className="peek-emoji">{locked.emoji}</span>
            <small>Boss round · Part {partFor(locked).number}</small>
            <h2>{locked.title}</h2>
            <p>
              This boss tests everything in “{partFor(locked).title}”. You have {partLeft(locked)} episode{partLeft(locked) === 1 ? '' : 's'} left there, so it may feel tough.
            </p>
            <button className="btn btn--primary btn--xl" onClick={onLearn}>
              📖 Finish Part {partFor(locked).number} first
            </button>
            <button
              className="btn-link"
              onClick={() => {
                const id = locked.id
                setLocked(null)
                onOpen(id)
              }}
            >
              Try the boss anyway
            </button>
          </div>
        </Sheet>
      )}

      {peek && (
        <Sheet onClose={() => setPeek(null)} label={`${peek.title} is coming soon`}>
          <div className="peek">
            <span className="peek-emoji">{peek.emoji}</span>
            <small>Master · {peek.kind} · coming soon</small>
            <h2>{peek.title}</h2>
            <p>{peek.text}</p>
            <p className="peek-soon">🔒 Master is not open yet. Leave your email and we will tell you the day it opens.</p>
            <NotifyForm source={`master_${peek.id}`.slice(0, 40)} title="Email me when Master opens" done="📬 You're on the list. We'll email you when Master opens." />
            <button className="btn-link" onClick={() => setPeek(null)}>
              Back to Master
            </button>
          </div>
        </Sheet>
      )}

      {soon && (
        <Sheet onClose={() => setSoon(null)} label={`${soon.title} is coming soon`}>
          <div className="peek">
            <span className="peek-emoji">{soon.emoji}</span>
            <small>Master · coming soon</small>
            <h2>{soon.title}</h2>
            <p>{soon.text}</p>
            {wanted.includes(soon.id) ? (
              <>
                <p className="peek-thanks">Thanks! Your vote is counted 💜</p>
                <NotifyForm source={`master_${soon.id}`} title="Want an email when it opens?" />
              </>
            ) : (
              <button
                className="btn btn--gold btn--xl"
                onClick={() => {
                  onWant(soon.id)
                  setWanted((w) => [...w, soon.id])
                }}
              >
                👍 I want this
              </button>
            )}
            <button className="btn-link" onClick={() => setSoon(null)}>
              Back to Master
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

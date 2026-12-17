import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Papi } from '../components/Papi'
import { parts, allEpisodes } from '../content'
import { OPEN_LABS } from '../build/labs'
import { levelFor, type Progress } from '../state/progress'
import { BOSSES, HEARTS, beltFor } from './bosses'
import { deepEpisodes } from './deepdives'

type Props = {
  progress: Progress
  onIssue: () => void
  onName: (name: string) => void
  onExit: () => void
  /** Analytics: what the learner did with their passport. */
  onAction: (what: 'download' | 'share' | 'linkedin' | 'cert_download' | 'cert_linkedin', ok: boolean) => void
}

const SITE = 'https://papairo.com'
const INKS = ['#c0392b', '#1f6f8b', '#6c3fb5', '#1d7a5e', '#b5651d', '#2c3e8f']
const TILT = [-8, 5, -3, 9, -6, 4]

export type Stamp = { id: string; emoji: string; label: string; sub: string; got: boolean; kind: 'learn' | 'build' | 'master'; stars?: number }

/** Every stamp a passport can hold, collected or not. */
export function passportStamps(p: Progress): Stamp[] {
  const learn = parts.map<Stamp>((part) => ({
    id: part.id,
    kind: 'learn',
    emoji: part.emoji,
    label: `Part ${part.number}`,
    sub: part.title,
    got: part.episodes.every((e) => p.completed.includes(e.id)),
  }))
  const build = OPEN_LABS.map<Stamp>((lab) => ({
    id: lab.id,
    kind: 'build',
    emoji: lab.emoji,
    label: `Lab ${lab.number}`,
    sub: lab.title,
    got: p.labsDone.includes(lab.id),
  }))
  const master = BOSSES.map<Stamp>((b) => ({
    id: b.id,
    kind: 'master',
    emoji: b.emoji,
    label: 'Boss',
    sub: b.title,
    got: !!p.bossStars[b.id],
    stars: p.bossStars[b.id] ?? 0,
  }))
  return [...learn, ...build, ...master]
}

const fmtDay = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** The passport's machine-readable strip, for the look of a real one. */
function mrz(name: string, no: string) {
  const n = (name || 'LEARNER').toUpperCase().replace(/[^A-Z]/g, '<').slice(0, 24)
  const l1 = `P<PAPAIRO<${n}`.padEnd(44, '<').slice(0, 44)
  const l2 = `${no}<<AI<FOUNDATIONS<<PAPAIRO<COM`.padEnd(44, '<').slice(0, 44)
  return [l1, l2]
}

async function snap(node: HTMLElement, file: string) {
  const url = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#0d0b12',
    // The on-screen spacing, glow and entrance animation would shift or crop the picture.
    style: { margin: '0', animation: 'none', boxShadow: 'none', transform: 'none' },
  })
  const blob = await (await fetch(url)).blob()
  return { url, file: new File([blob], file, { type: 'image/png' }) }
}

function download(url: string, name: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
}

export function Passport({ progress, onIssue, onName, onExit, onAction }: Props) {
  const book = useRef<HTMLDivElement>(null)
  const cert = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!progress.passport) onIssue()
  }, [progress.passport, onIssue])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])

  const pass = progress.passport ?? { no: 'PA·······', issued: new Date().toISOString().slice(0, 10) }
  const stamps = passportStamps(progress)
  const got = stamps.filter((s) => s.got).length
  const cleared = BOSSES.filter((b) => progress.bossStars[b.id]).length
  const belt = beltFor(cleared)
  const { level, title } = levelFor(progress.completed.length)
  const skills = allEpisodes.filter((e) => progress.completed.includes(e.id))
  const total = allEpisodes.length
  const certified = skills.length === total
  const name = progress.name || 'Your name'
  const [m1, m2] = mrz(progress.name, pass.no)
  const fileBase = `papairo-${(progress.name || 'learner').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  const run = async (what: 'download' | 'share' | 'cert_download', node: HTMLElement | null) => {
    if (!node || busy) return
    setBusy(what)
    try {
      const file = what === 'cert_download' ? `${fileBase}-certificate.png` : `${fileBase}-ai-passport.png`
      const { url, file: f } = await snap(node, file)
      if (what === 'share' && navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: 'My AI Passport', text: `I'm learning AI on Papairo: ${got} stamps so far. ${SITE}` })
      } else download(url, file)
      onAction(what, true)
    } catch (e) {
      // A cancelled share is not a failure worth reporting.
      if (!(e instanceof DOMException && e.name === 'AbortError')) onAction(what, false)
    } finally {
      setBusy(null)
    }
  }

  const issued = new Date(pass.issued + 'T12:00:00')
  const linkedInCert =
    'https://www.linkedin.com/profile/add?' +
    new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: 'AI Foundations',
      organizationName: 'Papairo',
      issueYear: String(issued.getFullYear()),
      issueMonth: String(issued.getMonth() + 1),
      certUrl: SITE,
      certId: pass.no,
    })
  const linkedInShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE)}`

  const group = (kind: Stamp['kind'], heading: string) => (
    <section className="pp-stamps-group">
      <h3>{heading}</h3>
      <div className="pp-stamps">
        {stamps
          .filter((s) => s.kind === kind)
          .map((s, i) => (
            <div
              key={s.id}
              className={`pp-stamp pp-stamp--${kind} ${s.got ? 'got' : ''}`}
              style={s.got ? ({ '--ink': kind === 'master' ? '#a8761a' : INKS[i % INKS.length], '--tilt': `${TILT[i % TILT.length]}deg` } as React.CSSProperties) : undefined}
              title={`${s.label}: ${s.sub}${s.got ? '' : ' (not yet)'}`}
            >
              <span className="pp-stamp-emoji">{s.got ? s.emoji : '·'}</span>
              <b>{s.label}</b>
              <small>{s.got ? (kind === 'master' ? `${'★'.repeat(s.stars ?? 0)}${'☆'.repeat(HEARTS - (s.stars ?? 0))}` : 'Cleared') : 'Not yet'}</small>
            </div>
          ))}
      </div>
    </section>
  )

  return (
    <div className="screen master passport-screen">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onExit} aria-label="Back to Master">
          ✕
        </button>
        <p className="prelab-kicker">My AI Passport</p>
        <span className="icon-btn" aria-hidden />
      </header>

      {!progress.name && (
        <form
          className="pp-name"
          onSubmit={(e) => {
            e.preventDefault()
            if (draft.trim()) onName(draft)
          }}
        >
          <label htmlFor="pp-name">Your passport needs a name</label>
          <div>
            <input id="pp-name" className="name-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Name as you want it shown" maxLength={40} autoComplete="name" />
            <button className="btn btn--gold" disabled={!draft.trim()}>
              Add
            </button>
          </div>
        </form>
      )}

      <div className="pp-book" ref={book}>
        <div className="pp-page pp-id">
          <div className="pp-band">
            <span className="pp-crest" aria-hidden>
              ✦
            </span>
            <span>Papairo · AI Passport</span>
            <span className="pp-band-no">{pass.no}</span>
          </div>
          <div className="pp-holder">
            <div className="pp-photo" style={{ background: belt.color }}>
              <Papi pose={certified ? 'graduation' : 'proud'} size={118} motion="none" />
            </div>
            <dl className="pp-fields">
              <div className="pp-field--wide">
                <dt>Holder</dt>
                <dd className="pp-holder-name">{name}</dd>
              </div>
              <div>
                <dt>Rank</dt>
                <dd>
                  Lv {level} · {title}
                </dd>
              </div>
              <div>
                <dt>Belt</dt>
                <dd>{belt.name}</dd>
              </div>
              <div>
                <dt>Skills</dt>
                <dd>
                  {skills.length} of {total}
                </dd>
              </div>
              <div>
                <dt>Stamps</dt>
                <dd>
                  {got} of {stamps.length}
                </dd>
              </div>
              <div>
                <dt>XP</dt>
                <dd>{progress.xp.toLocaleString()}</dd>
              </div>
              <div>
                <dt>Issued</dt>
                <dd>{fmtDay(pass.issued)}</dd>
              </div>
            </dl>
          </div>
          <div className="pp-mrz" aria-hidden>
            <span>{m1}</span>
            <span>{m2}</span>
          </div>
        </div>

        <div className="pp-page pp-visas">
          {group('learn', 'Learn · parts completed')}
          {group('build', 'Build · labs built')}
          {group('master', 'Master · bosses beaten')}
        </div>
      </div>

      <div className="pp-actions">
        <button className="btn btn--gold btn--xl" onClick={() => run('share', book.current)} disabled={!!busy}>
          {busy === 'share' ? 'Preparing…' : '📤 Share my passport'}
        </button>
        <div className="pp-actions-row">
          <button className="btn pp-btn" onClick={() => run('download', book.current)} disabled={!!busy}>
            {busy === 'download' ? 'Saving…' : '⬇️ Save image'}
          </button>
          <a className="btn pp-btn" href={linkedInShare} target="_blank" rel="noopener" onClick={() => onAction('linkedin', true)}>
            in Post on LinkedIn
          </a>
        </div>
      </div>

      <section className="pp-skills">
        <h2 className="master-h">Verified skills · {skills.length + progress.deepDone.length}</h2>
        {skills.length + progress.deepDone.length === 0 ? (
          <p className="master-sub">Finish your first episode and its skill is written into your passport.</p>
        ) : (
          <ul className="pp-skill-list">
            {[...skills, ...deepEpisodes.filter((e) => progress.deepDone.includes(e.id))].map((e) => (
              <li key={e.id}>
                <span>{e.emoji}</span>
                {e.canDo}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="pp-cert-wrap">
        <h2 className="master-h">Certificate · AI Foundations</h2>
        <div className={`pp-cert-frame ${certified ? '' : 'pp-cert-frame--locked'}`}>
          <div className="pp-cert" ref={cert}>
            <div className="pp-cert-inner">
              <p className="pp-cert-org">✦ Papairo ✦</p>
              <p className="pp-cert-kicker">Certificate of completion</p>
              <p className="pp-cert-this">This certifies that</p>
              <p className="pp-cert-name">{name}</p>
              <p className="pp-cert-text">
                has completed <b>AI Foundations</b>: all {total} episodes across {parts.length} parts, from how machines learn to AI agents that take action.
              </p>
              <div className="pp-cert-foot">
                <span>
                  <small>Issued</small>
                  {fmtDay(pass.issued)}
                </span>
                <span className="pp-seal" aria-hidden>
                  <Papi pose="graduation" size={64} motion="none" />
                </span>
                <span>
                  <small>Certificate ID</small>
                  {pass.no}
                </span>
              </div>
            </div>
          </div>
          {!certified && (
            <div className="pp-cert-lock">
              <span>🔒</span>
              <strong>
                {total - skills.length} episode{total - skills.length === 1 ? '' : 's'} to go
              </strong>
              <p>Finish all {total} episodes and this certificate is yours, with your name on it.</p>
            </div>
          )}
        </div>
        {certified && (
          <div className="pp-actions-row">
            <button className="btn pp-btn" onClick={() => run('cert_download', cert.current)} disabled={!!busy}>
              {busy === 'cert_download' ? 'Saving…' : '⬇️ Save certificate'}
            </button>
            <a className="btn pp-btn" href={linkedInCert} target="_blank" rel="noopener" onClick={() => onAction('cert_linkedin', true)}>
              in Add to LinkedIn
            </a>
          </div>
        )}
      </section>
    </div>
  )
}

/** The passport's spot at the top of the Master room. */
export function PassportCard({ progress, onOpen }: { progress: Progress; onOpen: () => void }) {
  const stamps = passportStamps(progress)
  const got = stamps.filter((s) => s.got)
  const cleared = BOSSES.filter((b) => progress.bossStars[b.id]).length
  return (
    <button className="pp-card" onClick={onOpen}>
      <span className="pp-cover" aria-hidden>
        <span className="pp-cover-crest">✦</span>
        <span className="pp-cover-title">
          AI
          <br />
          Passport
        </span>
        <span className="pp-cover-org">Papairo</span>
      </span>
      <span className="pp-card-text">
        <small>Your AI Passport</small>
        <strong>{progress.name ? `${progress.name}’s passport` : 'Your passport is ready'}</strong>
        <em>
          Every part, lab and boss you finish is stamped here. Share it, and earn your certificate.
        </em>
        <span className="pp-card-stamps">
          {stamps.map((s) => (
            <i key={s.id} className={s.got ? 'on' : ''}>
              {s.got ? s.emoji : ''}
            </i>
          ))}
        </span>
        <span className="pp-card-meta">
          {got.length} of {stamps.length} stamps · belt: {beltFor(cleared).name}
        </span>
      </span>
      <span className="continue-go" aria-hidden>
        ▶
      </span>
    </button>
  )
}

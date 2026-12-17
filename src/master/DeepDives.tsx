import { useEffect } from 'react'
import { Papi } from '../components/Papi'
import { Confetti } from '../components/Confetti'
import { parts } from '../content'
import type { Episode } from '../content/types'
import type { Progress } from '../state/progress'
import { DEEP_TOTAL, TRACKS, deepEpisodes, trackOf, type Track } from './deepdives'

/** The next deep dive to play: the first written one not finished yet. */
export const nextDeep = (p: Progress) => deepEpisodes.find((e) => !p.deepDone.includes(e.id)) ?? null

/** Deep dives at the top of the Master room: the new learning, ahead of everything else. */
export function DeepSection({ progress, onTrack, onPlay }: { progress: Progress; onTrack: (id: string) => void; onPlay: (id: string) => void }) {
  const done = progress.deepDone.length
  const next = nextDeep(progress)
  return (
    <section className="deep">
      <h2 className="master-h">Deep dives</h2>
      <p className="master-sub">
        {DEEP_TOTAL} next-level episodes that Learn doesn’t cover. Learn is episodes 1 to 30; Master takes you to 100.
      </p>
      <div className="deep-meter" role="progressbar" aria-valuemin={0} aria-valuemax={DEEP_TOTAL} aria-valuenow={done} aria-label="Deep dives finished">
        <i style={{ width: `${Math.max(2, (done / DEEP_TOTAL) * 100)}%` }} />
      </div>
      <p className="deep-meter-text">
        {done} of {DEEP_TOTAL} done · {deepEpisodes.length === DEEP_TOTAL ? `all ${DEEP_TOTAL} open` : `${deepEpisodes.length} open now · a new one every week`}
      </p>

      {next && (
        <button className="deep-next" onClick={() => onPlay(next.id)}>
          <span className="deep-next-emoji">{next.emoji}</span>
          <span className="deep-next-text">
            <small>
              {done ? 'Continue' : 'Start here'} · Episode {next.number} · {next.minutes} min
            </small>
            <strong>{next.title}</strong>
            <em>{next.tagline}</em>
          </span>
          <span className="continue-go" aria-hidden>
            ▶
          </span>
        </button>
      )}

      <ol className="deep-tracks">
        {TRACKS.map((t) => {
          const fin = t.episodes.filter((e) => progress.deepDone.includes(e.id)).length
          const open = t.episodes.length
          return (
            <li key={t.id}>
              <button className={`deep-track ${open ? '' : 'deep-track--soon'}`} onClick={() => onTrack(t.id)}>
                <span className="deep-track-emoji">{t.emoji}</span>
                <span className="deep-track-text">
                  <small>Track {t.number}</small>
                  <strong>{t.title}</strong>
                  <span className="deep-dots" aria-label={`${fin} of ${t.topics.length} finished, ${open} open`}>
                    {t.topics.map((_, i) => (
                      <i key={i} className={i < open ? (progress.deepDone.includes(t.episodes[i].id) ? 'done' : 'open') : ''} />
                    ))}
                  </span>
                  <span className="deep-track-meta">{open ? `${fin} of ${t.topics.length} · ${open} open` : 'Opening soon'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export function TrackView({ track, progress, onPlay, onExit }: { track: Track; progress: Progress; onPlay: (id: string) => void; onExit: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])
  const after = parts.find((p) => p.id === track.after)
  const first = TRACKS.slice(0, track.number - 1).reduce((n, t) => n + t.topics.length, 31)
  return (
    <div className="screen master track-screen">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onExit} aria-label="Back to Master">
          ✕
        </button>
        <p className="prelab-kicker">Deep dives · Track {track.number}</p>
        <span className="icon-btn" aria-hidden />
      </header>
      <section className="track-hero">
        <span className="boss-emoji">{track.emoji}</span>
        <h1>{track.title}</h1>
        <p>{track.blurb}</p>
        {after && <small>Builds on Learn Part {after.number}: {after.title}</small>}
      </section>
      <ol className="track-list">
        {track.topics.map((topic, i) => {
          const ep = track.episodes[i]
          const n = first + i
          const fin = ep && progress.deepDone.includes(ep.id)
          return (
            <li key={topic.title}>
              <button className={`track-ep ${ep ? '' : 'track-ep--soon'} ${fin ? 'track-ep--done' : ''}`} onClick={() => ep && onPlay(ep.id)} disabled={!ep}>
                <span className="track-ep-no">{fin ? '★' : n}</span>
                <span className="track-ep-text">
                  <strong>
                    {topic.emoji} {topic.title}
                  </strong>
                  <em>{ep ? `${ep.tagline} · ${ep.minutes} min` : 'Coming soon · one new deep dive each week'}</em>
                </span>
                {ep && (
                  <span className="continue-go" aria-hidden>
                    ▶
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function DeepDone({ episode, xp, next, onNext, onBack }: { episode: Episode; xp: number; next: Episode | null; onNext: () => void; onBack: () => void }) {
  const track = trackOf(episode.id)
  return (
    <div className="screen master boss boss--result">
      {xp > 0 && <Confetti count={70} />}
      <main className="boss-result">
        <Papi pose={episode.reward.pose} size={170} motion="jump" />
        <p className="levelup-kicker">Deep dive {episode.number} complete</p>
        <h1>{episode.reward.title}</h1>
        <p className="boss-proves">{episode.reward.line}</p>
        <div className="deep-cando">
          <small>New skill in your passport</small>
          <strong>You can now {episode.canDo.charAt(0).toLowerCase() + episode.canDo.slice(1)}.</strong>
        </div>
        {xp > 0 ? <p className="boss-xp">+{xp} XP</p> : <p className="boss-xp boss-xp--muted">Practice run · no new XP</p>}
        <p className="deep-track-note">
          Track {track.number} · {track.title}
        </p>
      </main>
      <footer className="lesson-foot boss-result-foot">
        {next ? (
          <>
            <button className="btn btn--xl btn--gold" onClick={onNext}>
              Next: {next.title} →
            </button>
            <button className="btn-link" onClick={onBack}>
              Back to Master
            </button>
          </>
        ) : (
          <button className="btn btn--xl btn--primary" onClick={onBack}>
            Back to Master
          </button>
        )}
      </footer>
    </div>
  )
}

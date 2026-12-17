import { Logo } from './Logo'
import { Papi } from './Papi'
import { allEpisodes } from '../content'
import { liveStreak, learnedToday, type Progress } from '../state/progress'
import { OPEN_LABS } from '../build/labs'

type Mode = 'learn' | 'build' | 'master'

type Props = {
  active: Mode
  progress: Progress
  onLearn?: () => void
  onBuild?: () => void
  onMaster?: () => void
}

/**
 * Desktop only (hidden below 1024px, where the top bar and the Learn/Build/Master pills stay as they are).
 * A fixed left rail: the brand, the three modes, and your streak and stars, so the hubs can use the full width.
 */
export function SideNav({ active, progress, onLearn, onBuild, onMaster }: Props) {
  const streak = liveStreak(progress)
  const eps = progress.completed.filter((id) => allEpisodes.some((e) => e.id === id)).length
  const labs = progress.labsDone.filter((id) => OPEN_LABS.some((l) => l.id === id)).length
  const items: { id: Mode; emoji: string; label: string; sub: string; go?: () => void; badge?: string }[] = [
    { id: 'learn', emoji: '📖', label: 'Learn', sub: `${eps} episode${eps === 1 ? '' : 's'} done`, go: onLearn },
    { id: 'build', emoji: '🛠️', label: 'Build', sub: `${labs} of ${OPEN_LABS.length} labs built`, go: onBuild },
    { id: 'master', emoji: '🏆', label: 'Master', sub: 'Boss rounds · passport', go: onMaster, badge: 'new' },
  ]
  return (
    <aside className={`sidenav ${active === 'master' ? 'sidenav--dark' : ''}`} aria-label="Papairo">
      <div className="sidenav-logo">
        <Logo size={26} onDark={active === 'master'} />
      </div>
      <nav className="sidenav-nav" aria-label="Papairo modes">
        {items.map((it) => (
          <button
            key={it.id}
            className={`sidenav-item ${active === it.id ? 'sidenav-item--on' : ''}`}
            aria-current={active === it.id ? 'page' : undefined}
            onClick={active === it.id ? undefined : it.go}
          >
            <span className="sidenav-emoji" aria-hidden>
              {it.emoji}
            </span>
            <span className="sidenav-text">
              <strong>
                {it.label} {it.badge && <span className="sidenav-new">{it.badge}</span>}
              </strong>
              <small>{it.sub}</small>
            </span>
          </button>
        ))}
      </nav>

      <div className="sidenav-stats">
        <div className={`sidenav-stat ${streak === 0 ? 'sidenav-stat--off' : ''}`}>
          <span aria-hidden>🔥</span>
          <strong>{streak}</strong>
          <small>day streak</small>
        </div>
        <div className="sidenav-stat">
          <span aria-hidden>⭐</span>
          <strong>{progress.xp}</strong>
          <small>stars</small>
        </div>
      </div>

      <div className="sidenav-today">
        <Papi pose={learnedToday(progress) ? 'proud' : 'curious'} size={54} motion="none" />
        <p>{learnedToday(progress) ? 'Done for today. Nice work!' : 'One episode today keeps your streak alive.'}</p>
      </div>
    </aside>
  )
}

import { Papi } from '../components/Papi'
import { Logo } from '../components/Logo'

/**
 * The first screen. One tap and you are playing: no name, no sign-up.
 * Papi asks for a name after the first episode, once there is a reason to care.
 */
export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="screen welcome">
      <h1 className="welcome-brand">
        <Logo size={34} />
        <span className="sr-only">: learn AI step by step, free</span>
      </h1>

      <div className="welcome-body enter">
        <Papi pose="happy" size={200} motion="pop" animated />
        <div className="bubble bubble--big">
          <p className="bubble-main">Can you think like ChatGPT? 🤔</p>
          <p className="bubble-sub">Play a 1-minute game and see what it is really doing. Then learn how AI works, one tiny step at a time.</p>
        </div>
        <button className="btn btn--primary btn--xl" onClick={onStart} autoFocus>
          ▶ Play the 1-minute game
        </button>
        <p className="welcome-fine">Free · No sign-up · Nothing to install</p>
        <ul className="welcome-points">
          <li><span>👆</span>You tap, guess, sort and tune. No long reading.</li>
          <li><span>🛠️</span>Hands-on labs: teach a real model, right in your browser.</li>
          <li><span>🌱</span>From “what is AI?” to ChatGPT and AI agents.</li>
        </ul>
        <nav className="welcome-guides" aria-label="Guides">
          <a href="/learn-ai/">Learn AI</a>
          <a href="/ai-for-beginners/">AI for beginners</a>
          <a href="/practice-ai/">Practice AI</a>
          <a href="/ai-glossary/">AI glossary</a>
        </nav>
      </div>
    </div>
  )
}

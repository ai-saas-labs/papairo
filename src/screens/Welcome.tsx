import { useState } from 'react'
import { Papi } from '../components/Papi'
import { Logo } from '../components/Logo'

export function Welcome({ onStart }: { onStart: (name: string) => void }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')

  return (
    <div className="screen welcome">
      <div className="welcome-brand">
        <Logo size={34} />
      </div>
      <h1 className="sr-only">Papairo: learn AI step by step, free</h1>

      {step === 0 ? (
        <div key="s0" className="welcome-body enter">
          <Papi pose="happy" size={220} motion="pop" animated />
          <div className="bubble bubble--big">
            <p className="bubble-main">Hi! I'm Papi 👋</p>
            <p className="bubble-sub">Let's learn how AI really works, one tiny step at a time.</p>
          </div>
          <ul className="welcome-points">
            <li><span>⏱️</span>Bite-sized episodes, about a minute each</li>
            <li><span>👆</span>You tap, sort, tune and predict. No long reading.</li>
            <li><span>🌱</span>From zero to AI agents. Each episode leaves you able to do something new.</li>
          </ul>
          <button className="btn btn--primary btn--xl" onClick={() => setStep(1)}>
            Let's go!
          </button>
          <p className="welcome-fine">Free · No sign-up · Your progress stays on this device</p>
          <nav className="welcome-guides" aria-label="Guides">
            <a href="/learn-ai/">Learn AI</a>
            <a href="/ai-for-beginners/">AI for beginners</a>
            <a href="/practice-ai/">Practice AI</a>
            <a href="/ai-glossary/">AI glossary</a>
          </nav>
        </div>
      ) : (
        <form
          key="s1"
          className="welcome-body enter"
          onSubmit={(e) => {
            e.preventDefault()
            onStart(name)
          }}
        >
          <Papi pose="curious" size={190} motion="pop" />
          <div className="bubble bubble--big">
            <p className="bubble-main">What should I call you?</p>
          </div>
          <input
            className="name-input"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 24))}
            placeholder="Your first name"
            autoFocus
            autoComplete="given-name"
            enterKeyHint="go"
            aria-label="Your first name"
          />
          <button className="btn btn--primary btn--xl" type="submit">
            Start episode 1 ✨
          </button>
          <button className="btn-link" type="button" onClick={() => onStart('')}>
            Skip
          </button>
        </form>
      )}
    </div>
  )
}

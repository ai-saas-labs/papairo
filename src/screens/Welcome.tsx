import { useState } from 'react'
import { Papi } from '../components/Papi'
import { Logo } from '../components/Art'

export function Welcome({ onStart }: { onStart: (name: string) => void }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')

  return (
    <div className="screen welcome">
      <div className="welcome-brand">
        <Logo size={34} />
        <span className="wordmark">Papairo</span>
      </div>

      {step === 0 ? (
        <div key="s0" className="welcome-body enter">
          <Papi pose="happy" size={210} motion="pop" />
          <div className="bubble bubble--big">
            <p className="bubble-main">Hi! I'm Papi 👋</p>
            <p className="bubble-sub">Your little origami AI buddy. Let's learn AI together, one tiny step at a time.</p>
          </div>
          <div className="welcome-pills">
            <span>⏱️ 1-minute lessons</span>
            <span>🎮 Tap, play, learn</span>
            <span>🆓 Free</span>
          </div>
          <button className="btn btn--primary btn--xl" onClick={() => setStep(1)}>
            Hi Papi!
          </button>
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
            aria-label="Your first name"
          />
          <button className="btn btn--primary btn--xl" type="submit">
            Start my journey ✨
          </button>
          <button className="btn-link" type="button" onClick={() => onStart('')}>
            Skip
          </button>
        </form>
      )}
    </div>
  )
}

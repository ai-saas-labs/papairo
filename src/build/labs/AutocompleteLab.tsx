import { useMemo, useState, type ReactNode } from 'react'
import type { Pose } from '../../content/types'
import { LabShell, useSteps } from '../LabShell'
import { Learned } from '../kit'
import type { LabProps } from './types'

const CHAPTERS = ['Before', 'Build it', 'After']
const STEPS = [
  { id: 'empty', chapter: 0 },
  { id: 'feed', chapter: 1 },
  { id: 'peek', chapter: 1 },
  { id: 'type', chapter: 2 },
  { id: 'more', chapter: 2 },
  { id: 'learned', chapter: 2 },
] as const

const SAMPLES: { id: string; emoji: string; label: string; text: string }[] = [
  {
    id: 'tale',
    emoji: '🏰',
    label: 'A fairy tale',
    text: `Once upon a time there was a little fox who lived in the forest. The little fox loved to run in the forest at night. One night the little fox saw a light in the sky. The light was a tiny star that had fallen into the forest. The star was cold and the star was scared. The little fox said, I will take you home. So the little fox and the star walked to the top of the hill. At the top of the hill the fox jumped as high as he could. The star flew back into the sky. Every night after that, the star was the brightest light in the sky, and the little fox was the happiest fox in the forest. Once upon a time there was a happy fox who looked at the sky every night.`,
  },
  {
    id: 'football',
    emoji: '⚽',
    label: 'A football diary',
    text: `Today we played football after school. I played in goal and I saved three shots. Then I played up front and I scored a goal. We won the game three to two. Our coach said we played really well today. Tomorrow we play football again, against the team from the next town. They are a really good team. I want to score a goal again. After the game we had pizza with the whole team. I love football and I love pizza. Next week we play in the big cup game. I think we can win the cup if we play really well. My dad will watch the game and my sister will watch the game too.`,
  },
  {
    id: 'kitchen',
    emoji: '🍳',
    label: 'Kitchen notes',
    text: `To make pancakes, mix the flour and the milk in a big bowl. Add one egg and a pinch of salt. Mix it well until it is smooth. Heat a little butter in the pan. Pour a spoon of the mix into the pan. Cook it for one minute, then turn it over. Cook it for one more minute. Serve the pancakes with honey or with fresh fruit. To make tea, boil the water and pour the water over the tea bag. Wait for three minutes. Add a little milk and a spoon of honey. Serve the tea with the pancakes.`,
  },
]

const tokens = (t: string) => t.toLowerCase().match(/[a-z']+/g) ?? []

type Model = { pairs: Map<string, Map<string, number>>; words: number }

function learn(text: string): Model {
  const w = tokens(text)
  const pairs = new Map<string, Map<string, number>>()
  for (let i = 0; i < w.length - 1; i++) {
    const m = pairs.get(w[i]) ?? new Map<string, number>()
    m.set(w[i + 1], (m.get(w[i + 1]) ?? 0) + 1)
    pairs.set(w[i], m)
  }
  return { pairs, words: w.length }
}

/** The words most often seen after `prev`, with how many times each was seen. */
function suggest(model: Model | null, prev: string | undefined, k = 3) {
  if (!model || !prev) return []
  const m = model.pairs.get(prev)
  if (!m) return []
  const total = [...m.values()].reduce((a, b) => a + b, 0)
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([word, n]) => ({ word, n, pct: Math.round((n / total) * 100) }))
}

export function AutocompleteLab({ lab, onExit, onFinish }: LabProps) {
  const { step, id, at, of, last, next } = useSteps(lab.id, STEPS)
  const [text, setText] = useState('')
  const [read, setRead] = useState<string[]>([])
  const [own, setOwn] = useState('')
  const [typed, setTyped] = useState('')
  const [accepted, setAccepted] = useState(0)
  const [look, setLook] = useState('')
  const [moreBefore, setMoreBefore] = useState<number | null>(null)

  const model = useMemo(() => (text.trim() ? learn(text) : null), [text])
  const prev = tokens(typed).at(-1)
  const endsWithSpace = /\s$/.test(typed) || typed === ''
  const sugg = endsWithSpace ? suggest(model, prev) : []
  const lookUp = suggest(model, tokens(look).at(-1), 5)

  const feed = (t: string, label: string) => {
    setText((x) => `${x}\n${t}`.trim())
    setRead((r) => [...r, label])
  }

  let pose: Pose = 'curious'
  let say: ReactNode = ''
  let task: ReactNode | undefined
  let win: ReactNode | undefined
  let winIcon: string | undefined
  let ready = false
  let cta: string | undefined

  if (id === 'empty') {
    pose = 'curious'
    say = 'This is your keyboard. The grey bar on top will suggest your next word. Type something.'
    task = 'Type a few words, with spaces'
    ready = tokens(typed).length >= 3
    win = 'Nothing! The keyboard has read no text, so it has no idea what usually comes next.'
    winIcon = '🫥'
  } else if (id === 'feed') {
    pose = 'building'
    say = 'Give it some writing to read. Your own is best: a message, a diary, a story. Or pick one of mine.'
    task = 'Give it some text to read'
    ready = !!model && model.words >= 40
    win = model ? `It read ${model.words} words and counted ${[...model.pairs.values()].reduce((a, m) => a + m.size, 0)} word pairs: which word came after which.` : ''
    winIcon = '📖'
  } else if (id === 'peek') {
    pose = 'investigating'
    say = 'Peek inside its brain. Type one word, and see what it has seen come next.'
    task = 'Look up a word'
    ready = lookUp.length > 0
    win = 'That is the whole model: a big table of counts. The most common next word becomes the first suggestion.'
    winIcon = '🔍'
  } else if (id === 'type') {
    pose = accepted ? 'proud' : 'happy'
    say = 'Now type again, and tap the suggestions. It writes in the style of what it read.'
    task = `Use 3 suggestions (${Math.min(accepted, 3)} of 3)`
    ready = accepted >= 3
    win = 'It finished your sentence by picking likely next words, one at a time. That is exactly how a chatbot writes too.'
  } else if (id === 'more') {
    pose = 'thinking'
    say = 'More text means more patterns. Feed it one more piece of writing.'
    task = 'Add more text'
    ready = moreBefore !== null && (model?.words ?? 0) > moreBefore
    win = `It now knows ${model?.words} words, up from ${moreBefore}. More examples, more word pairs, better guesses. Big chatbots read billions of words.`
    winIcon = '📚'
  } else if (id === 'learned') {
    pose = 'level-up'
    say = 'What you built has a name.'
    ready = true
    cta = 'Finish the build ✨'
  }

  const onNext = () => {
    if (id === 'type') setMoreBefore(model?.words ?? 0)
    if (!last) return next()
    onFinish([`Your keyboard read ${model?.words ?? 0} words`, `Used ${accepted} of its suggestions`, 'Saw that the model is just counts of which word comes next'])
  }

  const keyboard = (
    <div className="kb">
      <div className="kb-bar" aria-live="polite">
        {sugg.length ? (
          sugg.map((s) => (
            <button
              key={s.word}
              className="kb-sugg"
              onClick={() => {
                setTyped((t) => `${t}${s.word} `)
                setAccepted((n) => n + 1)
              }}
            >
              {s.word}
              <small>{s.pct}%</small>
            </button>
          ))
        ) : (
          <span className="kb-none">{model ? (endsWithSpace ? 'No idea what comes next…' : '…') : 'No suggestions'}</span>
        )}
      </div>
      <textarea className="kb-text" rows={3} value={typed} onChange={(e) => setTyped(e.target.value.slice(0, 300))} placeholder={id === 'type' ? 'Try: once upon a time…' : 'Start typing…'} aria-label="Type here" />
    </div>
  )

  const feeder = (
    <>
      <div className="options options--row3">
        {SAMPLES.map((s) => (
          <button key={s.id} className={`option ${read.includes(s.label) ? 'chosen' : ''}`} disabled={read.includes(s.label)} onClick={() => feed(s.text, s.label)}>
            <span className="option-emoji">{s.emoji}</span>
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <form
        className="feed-own"
        onSubmit={(e) => {
          e.preventDefault()
          if (own.trim()) feed(own, 'Your writing')
          setOwn('')
        }}
      >
        <textarea className="lab-input" rows={4} value={own} onChange={(e) => setOwn(e.target.value.slice(0, 5000))} placeholder="Or paste your own writing here…" aria-label="Your own writing" />
        <button className="btn btn--gold" disabled={!own.trim()}>
          📖 Let it read this
        </button>
      </form>
      {model && (
        <p className="kb-stats">
          📖 Read so far: <b>{model.words}</b> words ({read.join(', ')})
        </p>
      )}
    </>
  )

  return (
    <LabShell lab={lab} chapters={CHAPTERS} chapter={step.chapter} at={at} of={of} stepKey={id} pose={pose} say={say} task={task} win={win} winIcon={winIcon} ready={ready} cta={cta} onNext={onNext} onExit={onExit}>
      {id === 'empty' && keyboard}
      {id === 'feed' && feeder}
      {id === 'peek' && (
        <>
          <input className="lab-input" value={look} onChange={(e) => setLook(e.target.value.slice(0, 30))} placeholder={`Try “the”`} aria-label="A word to look up" />
          {tokens(look).length > 0 && (
            <div className="peek-table">
              <p>
                After “<b>{tokens(look).at(-1)}</b>”, it has seen:
              </p>
              {lookUp.length ? (
                lookUp.map((s) => (
                  <div key={s.word} className="peek-row">
                    <span>{s.word}</span>
                    <i style={{ width: `${Math.max(6, s.pct)}%` }} />
                    <small>
                      {s.n} time{s.n === 1 ? '' : 's'}
                    </small>
                  </div>
                ))
              ) : (
                <p className="lab-note">Never seen this word. Try one from the text it read.</p>
              )}
            </div>
          )}
        </>
      )}
      {id === 'type' && keyboard}
      {id === 'more' && (
        <>
          {feeder}
          {keyboard}
        </>
      )}
      {id === 'learned' && (
        <Learned term="Next-word prediction">
          Guess the next word from patterns in lots of text. Your keyboard only looks one word back. A chatbot looks at your whole message, and learned from billions of words, but the idea is the same.
        </Learned>
      )}
    </LabShell>
  )
}

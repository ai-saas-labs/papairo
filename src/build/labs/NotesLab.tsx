import { useMemo, useState } from 'react'
import { LabFrame, UnderTheHood, type Coach } from '../LabFrame'
import { ModelGate } from '../ModelGate'
import { LiveGate } from '../LiveGate'
import { cosine, embed, loadEmbedder } from '../local'
import { ask, liveErrorText, textOf } from '../live'
import { Range } from '../viz'
import type { LabProps } from './types'

const STAGES = ['Chunk your notes', 'Turn chunks into numbers', 'Search by meaning', 'Answer with and without RAG']

const SAMPLE = `Papi's Paper Café opens at 8 am and closes at 6 pm, Tuesday to Sunday. On Mondays the café is closed so the team can restock paper and clean the folding tables.

The guest Wi-Fi is called PaperCafe-Guest and the password is fold-it-2027. Please do not share the staff network password with guests.

Our café cat is a grey tabby called Mochi. Mochi sleeps on the window shelf most afternoons. Guests may pet Mochi but must not feed her, because she is on a special diet.

Wednesday is Crane Day: every pot of tea comes with a free paper crane folded by our staff. Crane Day started in 2021 and is the busiest day of the week.

Refunds: a guest can return any origami kit within 14 days with the receipt. Opened kits can be swapped for another kit but not refunded. Food and drinks are never refunded, but staff may offer a free replacement.

Our best-selling cake is the Lemon Fold, a lemon sponge with a layer of white chocolate shaped like a paper fan. It sells out by 2 pm on weekends, so we bake two extra on Saturday mornings.

Safety: never use glitter paper near the espresso machine, because glitter clogs the steam wand. If the fire alarm sounds, guests leave through the garden door and meet by the big oak tree.

The café was founded in 2019 by Origa, Papi's oldest friend. Origa still runs the Saturday folding workshop, which costs 12 euros and includes a cup of hot chocolate.`

const ASKS = ['What is the Wi-Fi password?', 'Can I feed the cat?', 'Can I get my money back for an opened kit?', 'When is the workshop and how much is it?']
const HUES = ['#e2dcff', '#fff1c2', '#dcf7ee', '#ffe3de', '#d9ecff', '#f3e1ff', '#e6f7c9', '#ffe9cc']

/** Groups whole sentences until a chunk reaches about `size` words. */
function chunk(text: string, size: number): string[] {
  const sentences = text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? []
  const out: string[] = []
  let cur: string[] = []
  let n = 0
  for (const s of sentences) {
    const w = s.trim().split(' ').length
    if (n + w > size && cur.length) {
      out.push(cur.join(' ').trim())
      cur = []
      n = 0
    }
    cur.push(s.trim())
    n += w
  }
  if (cur.length) out.push(cur.join(' ').trim())
  return out
}

/** Squashes 384-number vectors onto a 2D map (principal component analysis), so you can see which chunks sit close. */
function project(vecs: Float32Array[]): [number, number][] {
  const n = vecs.length
  const d = vecs[0]?.length ?? 0
  if (n < 2) return vecs.map(() => [0.5, 0.5])
  const mean = new Float32Array(d)
  vecs.forEach((v) => v.forEach((x, i) => (mean[i] += x / n)))
  const X = vecs.map((v) => v.map((x, i) => x - mean[i]))
  const comps: Float32Array[] = []
  for (let c = 0; c < 2; c++) {
    let v = new Float32Array(d).map((_, i) => Math.sin(i * (c + 1) + 1))
    for (let it = 0; it < 60; it++) {
      const s = X.map((row) => row.reduce((a, x, i) => a + x * v[i], 0))
      const nv = new Float32Array(d)
      X.forEach((row, r) => row.forEach((x, i) => (nv[i] += x * s[r])))
      comps.forEach((p) => {
        const dot = nv.reduce((a, x, i) => a + x * p[i], 0)
        nv.forEach((_, i) => (nv[i] -= dot * p[i]))
      })
      const norm = Math.hypot(...nv) || 1
      v = nv.map((x) => x / norm)
    }
    comps.push(v)
  }
  const pts = X.map((row) => comps.map((p) => row.reduce((a, x, i) => a + x * p[i], 0)) as [number, number])
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return pts.map(([x, y]) => [(x - x0) / (x1 - x0 || 1), (y - y0) / (y1 - y0 || 1)])
}

type Hit = { i: number; score: number }

export function NotesLab({ lab, onExit, onFinish }: LabProps) {
  const [stage, setStage] = useState(0)
  const [doc, setDoc] = useState(SAMPLE)
  const [size, setSize] = useState(40)
  const [touched, setTouched] = useState(false)
  const chunks = useMemo(() => chunk(doc, size), [doc, size])

  const [embReady, setEmbReady] = useState(false)
  const [vecs, setVecs] = useState<Float32Array[]>([])
  const [embedding, setEmbedding] = useState(false)

  const [q, setQ] = useState('')
  const [qVec, setQVec] = useState<Float32Array | null>(null)
  const [hits, setHits] = useState<Hit[]>([])
  const [searches, setSearches] = useState<string[]>([])
  const [searching, setSearching] = useState(false)

  const [answers, setAnswers] = useState<{ q: string; plain: string; rag: string; sent: string } | null>(null)
  const [answering, setAnswering] = useState(false)
  const [compared, setCompared] = useState(0)

  const map = useMemo(() => (vecs.length === chunks.length && vecs.length ? project(qVec ? [...vecs, qVec] : vecs) : []), [vecs, qVec, chunks.length])
  const top = hits.slice(0, 3)

  const embedAll = async () => {
    setEmbedding(true)
    const out: Float32Array[] = []
    for (const c of chunks) {
      out.push(await embed(c))
      setVecs([...out])
    }
    setEmbedding(false)
  }

  const search = async (question: string) => {
    if (!question.trim()) return
    setQ(question)
    setSearching(true)
    const v = await embed(question)
    setQVec(v)
    setHits(vecs.map((cv, i) => ({ i, score: cosine(v, cv) })).sort((a, b) => b.score - a.score))
    setSearches((s) => (s.includes(question) ? s : [...s, question]))
    setSearching(false)
  }

  const ragPrompt = (hitList: Hit[]) =>
    `Answer the question using only the notes below. If the notes do not contain the answer, say you don't know.\n\nNotes:\n${hitList
      .slice(0, 3)
      .map((h) => `[${h.i + 1}] ${chunks[h.i]}`)
      .join('\n')}`

  const answerBoth = async () => {
    setAnswering(true)
    const sent = ragPrompt(hits)
    try {
      const [plain, rag] = await Promise.all([
        ask({ messages: [{ role: 'user', content: q }], maxTokens: 250 }),
        ask({ system: sent, messages: [{ role: 'user', content: q }], maxTokens: 250 }),
      ])
      setAnswers({ q, plain: textOf(plain), rag: textOf(rag), sent })
      setCompared((c) => c + 1)
    } catch (e) {
      setAnswers({ q, plain: liveErrorText(e), rag: '', sent })
    }
    setAnswering(false)
  }

  const coach: Coach = (() => {
    if (stage === 0) {
      if (!touched) return { pose: 'curious', text: 'These are my café’s staff notes. Paste your own if you like. First job: cut them into chunks, small pieces I can search. Drag the chunk size.' }
      return { pose: 'learning', text: `${chunks.length} chunks. Too big and a chunk mixes many topics; too small and it loses context. Most apps use a few sentences.` }
    }
    if (stage === 1) {
      if (!embReady) return { pose: 'thinking', text: 'Next, each chunk becomes a list of 384 numbers that capture its meaning: an embedding. I need a small real embedding model for that.' }
      if (vecs.length < chunks.length) return { pose: 'investigating', text: embedding ? `Embedding chunk ${vecs.length + 1} of ${chunks.length}…` : 'Tap the button and watch every chunk become numbers.' }
      return { pose: 'happy', text: 'Every chunk has its fingerprint now. On the map, chunks about similar things land near each other. This list of vectors is a tiny vector database.' }
    }
    if (stage === 2) {
      if (searches.length === 0) return { pose: 'curious', text: 'Ask a question. I turn it into 384 numbers too, then find the chunks pointing the same way. No keyword matching!' }
      if (searches.length < 2) return { pose: 'investigating', text: `The star is your question. The best match scored ${top[0]?.score.toFixed(2)}. Try asking with different words than the notes use.` }
      return { pose: 'proud', text: 'That is retrieval: search by meaning. Now let’s hand those chunks to an AI.' }
    }
    if (!answers) return { pose: 'thinking', text: `Now the payoff. I will ask the AI “${q || 'your question'}” twice: once alone, once with the 3 chunks you found pasted in.` }
    return { pose: 'proud', text: 'Spot the difference? Without the notes, the AI guesses or admits it does not know. With them, it answers from YOUR data. That is RAG.' }
  })()

  const ready = stage === 0 ? touched && chunks.length >= 3 : stage === 1 ? vecs.length === chunks.length && !embedding : stage === 2 ? searches.length >= 2 && !searching : compared >= 1 && !answering
  const goal = [
    'Drag the chunk size and get at least 3 chunks',
    embReady ? `Embed every chunk (${vecs.length}/${chunks.length})` : 'Download the embedding model',
    `Search your notes twice (${searches.length}/2)`,
    'Ask the AI both ways and compare',
  ][stage]

  const next = () => {
    if (stage < STAGES.length - 1) return setStage(stage + 1)
    onFinish([
      `Cut ${doc.split(/\s+/).length} words into ${chunks.length} chunks of about ${size} words`,
      `Turned each chunk into 384 numbers with a real embedding model`,
      `Searched your notes by meaning ${searches.length} times`,
      'Compared an AI answer with and without your notes',
    ])
  }

  const Map = () => (
    <svg className="emb-map" viewBox="0 0 300 200" role="img" aria-label="Map of chunks by meaning">
      <rect x="0" y="0" width="300" height="200" rx="18" className="emb-bg" />
      {qVec &&
        map.length > chunks.length &&
        top.map((h) => <line key={h.i} x1={20 + map[chunks.length][0] * 260} y1={20 + map[chunks.length][1] * 160} x2={20 + map[h.i][0] * 260} y2={20 + map[h.i][1] * 160} className="emb-link" />)}
      {chunks.map((_, i) =>
        map[i] ? (
          <g key={i} transform={`translate(${20 + map[i][0] * 260} ${20 + map[i][1] * 160})`}>
            <circle r="13" fill={HUES[i % HUES.length]} className={top.some((h) => h.i === i) && qVec ? 'emb-hit' : 'emb-dot'} />
            <text textAnchor="middle" y="4" className="emb-n">
              {i + 1}
            </text>
          </g>
        ) : null,
      )}
      {qVec && map[chunks.length] && (
        <text x={20 + map[chunks.length][0] * 260} y={20 + map[chunks.length][1] * 160 + 7} textAnchor="middle" className="emb-q">
          ⭐
        </text>
      )}
    </svg>
  )

  return (
    <LabFrame lab={lab} stages={STAGES} stage={stage} coach={coach} goal={goal} ready={ready} onNext={next} onExit={onExit}>
      {stage === 0 && (
        <>
          <textarea className="lab-input" rows={5} value={doc} onChange={(e) => (setDoc(e.target.value), setTouched(true))} aria-label="Your notes" />
          <label className="knob">
            <span>
              ✂️ Chunk size <strong>~{size} words</strong>
            </span>
            <Range min={15} max={120} step={5} value={size} onChange={(e) => (setSize(+e.target.value), setTouched(true))} />
          </label>
          <ChunkList chunks={chunks} />
        </>
      )}

      {stage === 1 && (
        <>
          <ModelGate what="all-MiniLM-L6-v2, a real sentence-embedding model" size="about 23 MB" load={(on) => loadEmbedder(on)} ready={embReady} onReady={() => setEmbReady(true)} />
          {embReady && (
            <>
              {vecs.length < chunks.length && (
                <button className="btn btn--gold btn--xl" disabled={embedding} onClick={embedAll}>
                  {embedding ? `Embedding ${vecs.length + 1} of ${chunks.length}…` : `🔢 Embed ${chunks.length} chunks`}
                </button>
              )}
              <ul className="fingerprints">
                {chunks.map((c, i) => (
                  <li key={i}>
                    <span className="chunk-n" style={{ background: HUES[i % HUES.length] }}>
                      {i + 1}
                    </span>
                    <span className="fp">
                      {vecs[i]
                        ? Array.from(vecs[i].slice(0, 24)).map((x, k) => <i key={k} style={{ background: x >= 0 ? `rgba(75,50,195,${Math.min(1, x * 12)})` : `rgba(255,127,110,${Math.min(1, -x * 12)})` }} />)
                        : <em>{c.slice(0, 48)}…</em>}
                    </span>
                    {vecs[i] && <small>[{Array.from(vecs[i].slice(0, 2)).map((x) => x.toFixed(2)).join(', ')}, … 384]</small>}
                  </li>
                ))}
              </ul>
              {vecs.length === chunks.length && <Map />}
            </>
          )}
        </>
      )}

      {stage === 2 && (
        <>
          <form
            className="ask-row"
            onSubmit={(e) => {
              e.preventDefault()
              search(q)
            }}
          >
            <input className="lab-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask your notes something" aria-label="Question" />
            <button className="btn btn--gold" disabled={searching || !q.trim()}>
              🔎
            </button>
          </form>
          <div className="chips">
            {ASKS.map((a) => (
              <button key={a} className="chip chip--sm" onClick={() => search(a)} disabled={searching}>
                {a}
              </button>
            ))}
          </div>
          <Map />
          {hits.length > 0 && (
            <ol className="hits">
              {hits.slice(0, 3).map((h, rank) => (
                <li key={h.i}>
                  <span className="hit-score">{h.score.toFixed(2)}</span>
                  <span>
                    <small>
                      #{rank + 1} · chunk {h.i + 1}
                    </small>
                    {chunks[h.i]}
                  </span>
                </li>
              ))}
            </ol>
          )}
          <UnderTheHood title="How is the score computed?">
            <p>
              Cosine similarity: multiply the question’s 384 numbers with a chunk’s 384 numbers, pair by pair, and add them up. 1.0 means pointing the same way
              (same meaning), 0 means unrelated. Vector databases do exactly this, just across millions of chunks with clever shortcuts.
            </p>
          </UnderTheHood>
        </>
      )}

      {stage === 3 && (
        <LiveGate what="This step asks a real AI model your question twice, once with your notes and once without.">
          <div className="brief">
            <strong>Your question</strong>
            <p>{q}</p>
          </div>
          <button className="btn btn--gold btn--xl" disabled={answering || !q} onClick={answerBoth}>
            {answering ? 'Asking…' : answers ? '🔁 Ask both ways again' : '⚖️ Ask both ways'}
          </button>
          {answers && (
            <div className="duo">
              <div className="duo-card">
                <small>❌ Without RAG</small>
                <p>{answers.plain}</p>
              </div>
              <div className="duo-card duo-card--good">
                <small>✅ With your notes</small>
                <p>{answers.rag}</p>
              </div>
            </div>
          )}
          <UnderTheHood title="What does RAG actually send?">
            <p>Just text. The 3 best chunks are pasted above your question, with an instruction:</p>
            <pre className="code">{answers?.sent ?? ragPrompt(hits)}</pre>
          </UnderTheHood>
        </LiveGate>
      )}
    </LabFrame>
  )
}

function ChunkList({ chunks }: { chunks: string[] }) {
  return (
    <ol className="chunks">
      {chunks.map((c, i) => (
        <li key={i} style={{ background: HUES[i % HUES.length] }}>
          <small>
            Chunk {i + 1} · {c.split(' ').length} words
          </small>
          {c}
        </li>
      ))}
    </ol>
  )
}

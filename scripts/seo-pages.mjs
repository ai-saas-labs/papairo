/**
 * Builds the static, crawlable guide pages (public/<slug>/index.html) and public/sitemap.xml
 * from the real lesson and lab content, so search engines see plain HTML that never drifts
 * from what the app teaches.
 *
 *   npm run seo      (also runs at the start of `npm run build`)
 *
 * Bump SITE_UPDATED when page content changes in a way worth telling search engines about.
 */
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = 'https://papairo.com'
const SITE_UPDATED = '2026-12-16'
const MAX_DESCRIPTION = 155 // Bing flags descriptions over ~160 characters
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')

async function load(entry) {
  const r = await build({ entryPoints: [join(root, entry)], bundle: true, format: 'esm', write: false, platform: 'node', logLevel: 'silent', define: { __GIT_BRANCH__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_REF ?? '') } })
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))
}
const { parts, partLabel } = await load('src/content/index.ts')
const { LABS } = await load('src/build/labs.ts')

const episodes = parts.flatMap((p) => p.episodes)
const terms = parts.flatMap((p) =>
  p.episodes.flatMap((e) =>
    e.cards
      .filter((c) => c.type === 'insight' && c.term)
      .map((c) => ({ term: c.term, text: c.text, episode: e, part: p })),
  ),
)
const liveLabs = LABS.filter((l) => !l.soon)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slugify = (s) => s.toLowerCase().replace(/[“”’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/* ---------- shared pieces ---------- */

const NAV = [
  ['/learn-ai/', 'Learn AI'],
  ['/ai-for-beginners/', 'AI for beginners'],
  ['/learn-ai-from-scratch/', 'Roadmap'],
  ['/practice-ai/', 'Practice AI'],
  ['/ai-glossary/', 'AI glossary'],
  ['/teach-ai/', 'Teach AI'],
]

const ORG = {
  '@type': 'Organization',
  '@id': `${SITE}/#org`,
  name: 'Papairo',
  url: `${SITE}/`,
  logo: `${SITE}/brand/papairo-logo.png`,
}

const COURSE = {
  '@type': 'Course',
  '@id': `${SITE}/#course`,
  name: 'Learn AI step by step: from “What is AI?” to AI agents',
  description:
    'A free, beginner-friendly AI course in 30 bite-sized interactive episodes and hands-on labs. Learn AI from scratch: machine learning, neural networks, LLMs, prompt engineering, RAG and AI agents. No coding or maths needed.',
  url: `${SITE}/`,
  provider: { '@id': `${SITE}/#org` },
  inLanguage: 'en',
  isAccessibleForFree: true,
  educationalLevel: 'Beginner',
  teaches: parts.map((p) => p.title).concat(['Machine learning', 'Neural networks', 'Large language models', 'Prompt engineering', 'RAG', 'AI agents']),
  offers: { '@type': 'Offer', category: 'Free', price: 0, priceCurrency: 'USD' },
  hasCourseInstance: {
    '@type': 'CourseInstance',
    courseMode: 'Online',
    courseWorkload: `PT${episodes.reduce((n, e) => n + (e.minutes || 1), 0)}M`,
  },
  syllabusSections: parts.map((p) => ({ '@type': 'Syllabus', name: `${partLabel(p)}: ${p.title}`, description: p.blurb })),
}

const breadcrumb = (path, name) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Papairo', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name, item: `${SITE}${path}` },
  ],
})

const faqLd = (faq) => ({
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
})

const faqHtml = (faq) => `
  <section>
    <h2>Questions people ask</h2>
    ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>`

const cta = (text = 'Start learning AI, free') => `
  <p class="cta"><a class="btn" href="/">${esc(text)}</a><span>Free · No sign-up · About a minute an episode</span></p>`

const curriculumHtml = (withCanDo = true) =>
  parts
    .map(
      (p) => `
    <h3>${partLabel(p)}${p.optional ? ' (optional)' : ''}: ${esc(p.title)}</h3>
    <p>${esc(p.blurb)}</p>
    <ol>
      ${p.episodes
        .map((e) => `<li><strong>${esc(e.title)}</strong>: ${esc(e.tagline)}.${withCanDo ? ` <em>You will be able to: ${esc(e.canDo.charAt(0).toLowerCase() + e.canDo.slice(1))}.</em>` : ''}</li>`)
        .join('\n      ')}
    </ol>`,
    )
    .join('')

const labsHtml = () =>
  LABS.map(
    (l) => `
    <li><strong>Lab ${l.number}. ${esc(l.title)}</strong>${l.soon ? ' <span class="soon">coming soon</span>' : ''}: ${esc(l.tagline)}
      <br /><small>Puts ${esc(l.pairs)} into practice. You ${esc(l.built)}.</small></li>`,
  ).join('')

function page({ path, title, description, h1, lede, pose = 'happy', body, faq = [], ld = [] }) {
  const url = `${SITE}${path}`
  const graph = [ORG, breadcrumb(path, h1), ...ld, ...(faq.length ? [faqLd(faq)] : [])]
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${url}" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <meta name="theme-color" content="#FBFAFF" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Papairo" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${SITE}/og-image.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${SITE}/og-image.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@500;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/guide.css" />
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>
<body>
  <header class="top">
    <a class="logo" href="/"><img src="/brand/papairo-logo.png" alt="Papairo" width="140" height="54" /></a>
    <nav aria-label="Guides">${NAV.map(([href, label]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
  </header>
  <main>
    <section class="hero">
      <div>
        <h1>${esc(h1)}</h1>
        <p class="lede">${lede}</p>
        ${cta()}
      </div>
      <img src="/papi/${pose}.webp" alt="Papi, the Papairo origami AI buddy" width="220" height="220" />
    </section>
    ${body}
    ${faq.length ? faqHtml(faq) : ''}
    <section class="end">
      <h2>Ready when you are</h2>
      <p>Papairo teaches AI the way a game teaches you to play: one small step, then you try it. Your progress stays on your device.</p>
      ${cta('Start episode 1: What is AI?')}
    </section>
  </main>
  <footer>
    <p><a href="/">Papairo</a>: Learn, build, master AI concepts step by step.</p>
    <p>${NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join(' · ')}</p>
    <p><a href="mailto:founder@kagithatechnologies.in?subject=Papairo%20feedback">Send feedback</a> · <a href="/privacy/">Privacy and cookies</a> · <a href="/terms/">Terms</a></p>
  </footer>
</body>
</html>
`
}

/* ---------- the pages ---------- */

const N = episodes.length
const pages = []

pages.push({
  path: '/learn-ai/',
  title: 'Learn AI Step by Step: Free Interactive AI Course | Papairo',
  description: `Learn AI for free in ${N} bite-sized, interactive episodes. Go from “what is AI?” to LLMs, RAG and AI agents. No coding, no maths, no sign-up.`,
  h1: 'Learn AI step by step, free',
  lede: `Papairo is a free AI course you play instead of read. ${N} one-minute episodes take you from <strong>“what is AI?”</strong> to <strong>ChatGPT-style models, RAG and AI agents</strong>, with quick questions, sorting games and tiny simulators along the way.`,
  pose: 'learning',
  ld: [COURSE],
  body: `
  <section>
    <h2>How learning AI works on Papairo</h2>
    <ul class="ticks">
      <li><strong>One idea per episode.</strong> Each episode takes about a minute and ends with one thing you can now do, like “explain what a model is when you hear it in the news”.</li>
      <li><strong>You try it, then it gets a name.</strong> You sort, predict, drag a knob or train a tiny model first. The term arrives after you have felt it.</li>
      <li><strong>Learn, then build.</strong> Parts pair with hands-on labs where you build the thing yourself: teach your camera, count the tokens in your own words, map word meanings, and, in Pro, build your own chatbot and give a live AI tools.</li>
      <li><strong>Start anywhere.</strong> New to AI? Start at episode 1. Know the basics? Jump to any part.</li>
    </ul>
  </section>
  <section>
    <h2>The full AI curriculum: ${parts.length} parts, ${N} episodes</h2>
    ${curriculumHtml()}
  </section>
  <section>
    <h2>Hands-on AI labs</h2>
    <ul>${labsHtml()}</ul>
    <p><a href="/practice-ai/">More on practising AI with the labs</a></p>
  </section>`,
  faq: [
    ['Is Papairo really free?', 'Yes. Every episode and every open lab is free, with no sign-up and no card. Your progress is saved in your browser.'],
    ['Do I need to know coding or maths to learn AI here?', 'No. Papairo explains AI in plain English with pictures, games and tiny simulators. You never need to write code or do maths.'],
    ['How long does it take to learn the basics of AI?', `Each episode takes about a minute. Part 1 (the basics) is 5 episodes, and the whole ${N}-episode journey takes well under an hour of tapping, spread over as many days as you like.`],
    ['What will I be able to do at the end?', 'Explain how AI, machine learning, neural networks and chatbots like ChatGPT work, write better prompts, spot hallucinations, and understand RAG, vector databases, tool use, MCP and AI agents.'],
    ['Does it work on my phone?', 'Yes. Papairo is built for phones first and works on any modern browser, on phone, tablet or computer.'],
  ],
})

const p1 = parts[0]
const basics = terms.filter((t) => t.part.number <= 2)
pages.push({
  path: '/ai-for-beginners/',
  title: 'AI for Beginners: Learn What AI Is in Plain English | Papairo',
  description: 'AI for beginners, explained simply: what AI is, how machine learning works and how neural networks learn, in one-minute interactive episodes. Free.',
  h1: 'AI for beginners, in plain English',
  lede: 'Never studied AI? Perfect. Papairo starts from zero and explains each idea with an everyday example first, like guessing the next word the way ChatGPT does, then lets you try it yourself.',
  pose: 'curious',
  ld: [COURSE],
  body: `
  <section>
    <h2>Start here: ${esc(p1.title)}</h2>
    <p>${esc(p1.blurb)} Finish these ${p1.episodes.length} episodes and you can:</p>
    <ul class="ticks">${p1.outcome.youCan.map((y) => `<li>${esc(y)}</li>`).join('')}</ul>
    <ol>${p1.episodes.map((e) => `<li><strong>${esc(e.title)}</strong>: ${esc(e.tagline)}</li>`).join('')}</ol>
  </section>
  <section>
    <h2>The beginner’s AI ideas, explained simply</h2>
    <dl>
      ${basics.map((t) => `<dt>${esc(t.term)}</dt><dd>${esc(t.text)}</dd>`).join('\n      ')}
    </dl>
    <p>Want every term in one place? See the <a href="/ai-glossary/">AI glossary for beginners</a>.</p>
  </section>
  <section>
    <h2>Where beginners go next</h2>
    <p>After the basics, Papairo opens up how AI “thinks” and how chatbots like ChatGPT, Claude and Gemini work: ${parts
      .slice(1)
      .map((p) => `<strong>${esc(p.title)}</strong> (${esc(p.blurb.replace(/\.$/, '').toLowerCase())})`)
      .join(', ')}. See the <a href="/learn-ai-from-scratch/">full roadmap</a>.</p>
  </section>`,
  faq: [
    ['What is AI, in one sentence?', terms[0].text],
    ['What is the difference between AI and machine learning?', 'AI is the big goal: computers doing things that normally need human intelligence. Machine learning is one way to get there, where the computer learns patterns from examples instead of following rules a person wrote.'],
    ['Is AI hard to learn for a beginner?', 'Not the ideas. Papairo explains each one with an everyday example and a quick game, about a minute at a time, with no maths or coding.'],
    ['What should a beginner learn first about AI?', 'Start with what AI and machine learning are, how a machine learns from data, the three ways machines learn, and what a model is. That is Part 1 of Papairo.'],
  ],
})

pages.push({
  path: '/learn-ai-from-scratch/',
  title: 'Learn AI From Scratch: A 6-Step Roadmap for Beginners | Papairo',
  description: `Learn AI from scratch in ${parts.length} steps: the basics, neural networks, how ChatGPT works, prompting, RAG and AI agents. A free, interactive beginner roadmap.`,
  h1: 'Learn AI from scratch: your roadmap',
  lede: `No background needed. This roadmap takes you through ${parts.length} stages, in the order that makes each next idea easy. Each stage is a part of Papairo, and each ends with things you can actually do.`,
  pose: 'investigating',
  ld: [COURSE],
  body: `
  <section>
    <h2>The roadmap</h2>
    ${parts
      .map(
        (p) => `
    <article class="step">
      <h3>${p.optional ? 'Optional deep dive' : partLabel(p).replace('Part', 'Step')}: ${esc(p.title)}</h3>
      <p>${esc(p.blurb)} <em>${p.episodes.length} episodes: ${p.episodes.map((e) => esc(e.title)).join(', ')}.</em></p>
      <p><strong>${esc(p.outcome.stage)}.</strong> You can:</p>
      <ul class="ticks">${p.outcome.youCan.map((y) => `<li>${esc(y)}</li>`).join('')}</ul>
      ${(() => {
        const lab = LABS.find((l) => l.number === p.number)
        return lab ? `<p class="lab">🛠️ Practise it: <strong>Lab ${lab.number}, ${esc(lab.title)}</strong>${lab.soon ? ' (coming soon)' : ''}. ${esc(lab.tagline)}</p>` : ''
      })()}
    </article>`,
      )
      .join('')}
  </section>`,
  faq: [
    ['Can I really learn AI from scratch with no experience?', 'Yes. Papairo assumes nothing: no coding, no maths, no tech background. Every idea starts with an everyday example.'],
    ['In what order should I learn AI?', `Basics first (what AI and machine learning are), then how neural networks learn, then how language models like ChatGPT work, then using AI well, then AI with your own data (RAG), then AI that takes action (agents). That is the order of Papairo’s ${parts.length} parts.`],
    ['How long does it take to learn AI from scratch?', `The ${N} episodes take about a minute each. Many learners do one part a day and finish the roadmap in about a week.`],
  ],
})

pages.push({
  path: '/practice-ai/',
  title: 'Practice AI Hands-On: Free Interactive AI Labs | Papairo',
  description: 'Practice AI hands-on: teach your webcam, write with a tiny AI, count tokens and map word meanings in your browser. Free labs, plus Pro labs with a live AI.',
  h1: 'Practice AI by building it',
  lede: 'Reading about AI only goes so far. In every Papairo lab you see a problem first, build the fix yourself, then see the difference. Free labs run real models in your browser. Pro labs let you work with a live AI.',
  pose: 'building',
  body: `
  <section>
    <h2>The labs</h2>
    ${liveLabs
      .map(
        (l) => `
    <article class="step">
      <h3>${l.emoji} Lab ${l.number}: ${esc(l.title)}</h3>
      <p>${esc(l.tagline)}${l.minutes ? ` About ${l.minutes} minutes.` : ''}</p>
      ${l.tier === 'pro' ? '<p><small>Pro lab</small></p>' : '<p><small>Free lab</small></p>'}
      ${l.brief ? `<p><strong>You will learn:</strong> ${esc(l.brief.learn)}</p><ol><li>${esc(l.brief.before)}</li><li>${esc(l.brief.build)}</li><li>${esc(l.brief.after)}</li></ol>` : ''}
      ${l.terms ? `<p><small>Words you will own afterwards: ${l.terms.map(esc).join(', ')}.</small></p>` : ''}
    </article>`,
      )
      .join('')}
    ${LABS.some((l) => l.soon) ? `<h3>Coming soon</h3>
    <ul>${LABS.filter((l) => l.soon).map((l) => `<li><strong>${esc(l.title)}</strong>: ${esc(l.tagline)}</li>`).join('')}</ul>` : ''}
  </section>
  <section>
    <h2>Practice in every episode, too</h2>
    <p>Each of the ${N} Learn episodes is practice, not reading: you answer quick questions, sort examples into groups, put steps in order, drag sliders, break sentences into tokens and predict the next word like a language model does.</p>
  </section>`,
  faq: [
    ['How can I practice AI as a beginner?', 'Start by building tiny models whose insides you can see. In Papairo’s first lab you teach your webcam to tell thumbs up from thumbs down, catch where it fails, and fix it with more varied examples.'],
    ['Do the AI labs need coding?', 'No. You build by labelling, dragging, picking and testing. The code runs for you in the browser.'],
    ['Are the models in the labs real?', 'Yes. The free labs run real small models in your browser, on your own camera, voice and writing. The Pro labs talk to a live AI model, Claude by Anthropic.'],
  ],
})

pages.push({
  path: '/ai-glossary/',
  title: `AI Glossary for Beginners: ${terms.length} AI Terms Explained Simply | Papairo`,
  description: `${terms.length} AI terms explained in plain English: machine learning, neural network, token, embedding, transformer, LLM, RAG, MCP, AI agent and more.`,
  h1: 'AI glossary: the words, explained simply',
  lede: `Every AI term you keep hearing, in one or two plain sentences. Each one comes from a one-minute Papairo episode where you can try the idea yourself.`,
  pose: 'thinking',
  ld: [
    {
      '@type': 'DefinedTermSet',
      '@id': `${SITE}/ai-glossary/#terms`,
      name: 'Papairo AI glossary',
      hasDefinedTerm: terms.map((t) => ({ '@type': 'DefinedTerm', name: t.term, description: t.text, url: `${SITE}/ai-glossary/#${slugify(t.term)}` })),
    },
  ],
  body: `
  <section>
    <p class="jump">${terms.map((t) => `<a href="#${slugify(t.term)}">${esc(t.term)}</a>`).join(' ')}</p>
    ${parts
      .map(
        (p) => `
    <h2>${esc(p.title)}</h2>
    <dl>
      ${terms
        .filter((t) => t.part === p)
        .map((t) => `<dt id="${slugify(t.term)}">${esc(t.term)}</dt><dd>${esc(t.text)} <small>From episode ${t.episode.number}, “${esc(t.episode.title)}”.</small></dd>`)
        .join('\n      ')}
    </dl>`,
      )
      .join('')}
  </section>`,
})

pages.push({
  path: '/teach-ai/',
  title: 'Teach AI to Students and Beginners: Free Interactive Lessons | Papairo',
  description: 'Free, ready-made lessons to teach AI in class or at home: one-minute interactive episodes and hands-on labs, from AI basics to agents. No accounts needed.',
  h1: 'Teach AI with ready-made, one-minute lessons',
  lede: 'Teachers, parents, trainers and team leads use Papairo to introduce AI without slides or jargon. Each episode is one idea, about a minute long, and ends with something the learner can now explain.',
  pose: 'proud',
  ld: [COURSE],
  body: `
  <section>
    <h2>Why Papairo works for teaching AI</h2>
    <ul class="ticks">
      <li><strong>No accounts, no setup.</strong> Learners open papairo.com and start. Nothing to install, no emails to collect.</li>
      <li><strong>Short enough for any lesson.</strong> Use one episode as a warm-up, or a whole part as a lesson.</li>
      <li><strong>Clear outcomes.</strong> Every episode names the skill it leaves behind, so you can check understanding with one question.</li>
      <li><strong>Hands-on.</strong> The free labs let a class teach a webcam, train a voice model, write with a tiny language model, count tokens and map word meanings.</li>
      <li><strong>Honest.</strong> Nothing is faked: the small models in the labs are real, and their numbers are real.</li>
    </ul>
  </section>
  <section>
    <h2>Lesson plan ideas</h2>
    ${parts
      .map(
        (p) => `
    <h3>Lesson ${p.number}: ${esc(p.title)}</h3>
    <p>Play episodes ${p.episodes[0].number} to ${p.episodes.at(-1).number}${(() => {
          const lab = liveLabs.find((l) => l.number === p.number)
          return lab ? `, then Lab ${lab.number} (${esc(lab.title)})` : ''
        })()}. Check-in question: “${esc(p.episodes[0].canDo)}.”</p>
    <p><small>Learners leave able to: ${p.outcome.youCan.map((y) => esc(y.charAt(0).toLowerCase() + y.slice(1))).join('; ')}.</small></p>`,
      )
      .join('')}
  </section>`,
  faq: [
    ['What age is Papairo for?', 'It is written for adults and teenagers who are new to AI. The language is plain and the examples are everyday, so curious younger learners often follow along too.'],
    ['Can I use Papairo in a classroom for free?', 'Yes. Papairo is free to use, with no sign-up, so a whole class can start at once.'],
    ['Do students need their own accounts?', 'No. Progress is saved in each browser, so there are no accounts or student data to manage.'],
  ],
})

/* ---------- write ---------- */

for (const p of pages) {
  if (p.description.length > MAX_DESCRIPTION) throw new Error(`seo: description for ${p.path} is ${p.description.length} characters, keep it to ${MAX_DESCRIPTION}`)
  const file = join(pub, p.path, 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, page(p))
}

const urls = [
  { loc: `${SITE}/`, priority: '1.0' },
  ...pages.map((p) => ({ loc: `${SITE}${p.path}`, priority: '0.8' })),
]
writeFileSync(
  join(pub, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${SITE_UPDATED}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n')}
</urlset>
`,
)
writeFileSync(join(root, 'scripts', 'seo-urls.json'), JSON.stringify(urls.map((u) => u.loc), null, 2) + '\n')
console.log(`seo: wrote ${pages.length} guide pages and sitemap.xml (${urls.length} URLs, ${terms.length} glossary terms)`)

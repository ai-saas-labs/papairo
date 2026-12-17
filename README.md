# Papairo

**Learn, build, master AI concepts step by step**, with Papi, the little origami AI buddy.

Live at **https://papairo.com** (www.papairo.com and papairo.kagitha.com redirect there).

Bite-sized, tap-to-play lessons instead of long articles. Each episode is about a minute of short cards
(Papi talking, quick questions, sorting games, a tiny training simulator) and ends with a Papi level-up.

This version covers the full *Learn* journey: **30 episodes in 6 parts**, from "What is AI?" to AI agents,
and **Build: hands-on labs**, one per part, where learners build the thing themselves. Labs 1 to 4 are live; labs 5 and 6 show as "coming soon" (with an "I want this" vote) until the live model is switched on. *Master* shows as a "soon" tab.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Where things live

| Path | What |
| --- | --- |
| `src/content/part1.ts` … `part6.ts` | All lesson content, one file per part. `src/content/index.ts` lists the parts in order. |
| `src/content/types.ts` | The card types a lesson can use (talk, choice, reveal, insight, multi, sort, order, train, tryModel, slider, tokens, predict, match, chat, recap). |
| `src/cards/Cards.tsx` | How each card type looks and plays. |
| `src/screens/` | Welcome, Journey map, Lesson player, Level-up. |
| `src/state/progress.ts` | Progress, XP, streak, resume spot and episode ratings, saved in the browser (localStorage). |
| `src/lib/track.ts` | Product analytics events. Sends nothing until an analytics script is added to `index.html` (see below). |
| `src/components/Logo.tsx` | The wordmark (three gold sparks over the "o") and the square app icon. Exports for use elsewhere are in `public/brand/`. |
| `public/papi/` | Papi poses, cut out from the brand art. `public/papi/anim/` holds the looping animated poses (happy, learning, proud, oops, level-up). |
| `src/styles.css` | Brand colors (top of file) and all styling. |

## How the journey behaves

- Every episode has a `canDo` line (the skill it leaves you with) and every part an `outcome` (where finishing it puts you). They show on the level-up screen, the part-complete card and the "What you can do now" sheet on the journey.
- The first episode of every part is open, so someone who knows the basics can jump ahead. Inside a part, episodes unlock in order.
- Leaving an episode saves the spot. Finished episodes can be replayed for practice, without earning XP again.
- In a lesson: `Enter` continues, `←` goes back a card, `Esc` leaves.

## Build labs

The open labs (1 to 4) run **one small step at a time**: Papi says one thing, a gold banner gives the one action, and
Continue only appears once the learner has done it. Each lab starts from an everyday story, lets the learner predict
before every reveal, and names the concept ("You just met: Training data") only after they have done it by hand.
Nothing is faked: the models are tiny but real, and every number on screen comes from them.

| Lab | What the learner does | Where it runs |
| --- | --- | --- |
| 1. Teach a machine | Labels 8 messages as spam or friend and watches Papi's notebook fill with word tallies, tests it on new and self-typed messages, catches it calling "Are you free for lunch?" spam, and fixes it with 4 more examples instead of a rule. | In the browser: a word-counting classifier (`src/build/spam.ts`). |
| 2. Tune the knobs | Finds pizza prices from 4 receipts by dragging two knobs (plain price, extra per topping), then watches Papi learn them alone, one receipt at a time (guess, check, nudge), tries three nudge sizes, and prices a pizza no receipt showed. | In the browser: per-receipt gradient descent in `labs/KnobsLab.tsx`. |
| 3. Tokens and temperature | Chops their own name with SmolLM2's real tokenizer, hunts for a word that breaks into 4+ tokens, flips tokens to IDs, then picks next tokens from SmolLM2-135M's real chances and writes the same story cold and hot. | Real open model, downloaded once (~120 MB) and run in the browser with Transformers.js. The token chapter needs only ~2 MB, and the lab can be finished there. |
| 4. Prompt gym | Guesses whether Papi's vague prompt will work, runs it against 3 reviews and watches a code grader fail it, then fixes it with tap-to-add building blocks (or their own words) until every test passes. Two more jobs teach a few-shot example (booking form JSON) and a role (explain to a 7-year-old). Names: test cases, prompt engineering, few-shot example, system prompt. | Live Claude model (Haiku) through `api/llm.ts`. |
| 5. Chat with your notes | Chunks a document, embeds each chunk with all-MiniLM-L6-v2, searches by meaning on a 2D map, then compares answers with and without RAG. | Embeddings in the browser (~23 MB download); the answer step uses the live model. |
| 6. Build Papi a helper | Packs tools (calculator, calendar, notes), gives Papi a job, approves or denies each tool call in the think → act → observe loop, then faces a prompt injection hidden in the notes. | Live Claude model decides; the tools run as code in the browser. |

Code lives in `src/build/`: `BuildHub.tsx` (the Build tab), `LabShell.tsx` (the step-by-step frame for labs 1 to 4),
`LabFrame.tsx` (the older frame for labs 5 and 6, and the finish screen),
`labs/*.tsx` (one file per lab), `local.ts` (in-browser models), `live.ts` + `LiveGate.tsx` (live model client).

### Switching on the live model (labs 4, 5 and 6)

Pro labs (6 to 11) and the whole Master section are paid and not released yet. On the live site (Vercel builds of `main`) they show as tiles people can look at, and tapping one offers an email signup instead of opening it. Every other branch, and local dev, can play them for review. `PRO_LOCKED` in `src/release.ts` controls the site, and `api/llm.ts` refuses every request on production and on `main`. To release Pro: set `PRO_LOCKED` to false and set `PAPAIRO_PRO=open` in the Vercel project.

`api/llm.ts` is a Vercel Function that relays to Claude with limits (size caps, max tokens, a per-instance rate limit).
The browser builds every prompt and runs every tool, so learners see exactly what is sent.

1. In the Vercel project, add the environment variable `ANTHROPIC_API_KEY` (from the Claude Console), and redeploy.
2. The relay is locked to `claude-haiku-5-5`, Claude's cheapest model. Premium models (Sonnet, Opus, Fable) cannot be reached: the `PAPAIRO_MODEL` variable is ignored, the browser cannot name a model, no fallback models are used, and the relay switches itself off if a reply ever comes from another model. To change the model, edit `CHEAPEST_MODEL` in `api/llm.ts`.
3. Set a monthly spend limit on the key in the Claude Console, since the site is public.

Without the key, those steps show "This step needs a live AI model" and everything else keeps working.
Locally, `ANTHROPIC_API_KEY=... npm run dev` serves the same function at `/api/llm`.

## Measuring whether people like it

The live site sends events to **PostHog** (US Cloud), set up in `src/lib/track.ts`. PostHog loads after the app, in its own
chunk, and nothing is sent from `npm run dev` or localhost. Session replay (inputs masked) and error tracking come with it.

| Event | Props | Answers |
| --- | --- | --- |
| `$pageview`, `app_open` | `first_visit`, `days_since_last_visit`, `returned_next_day` | Do people come back the next day? (Also: PostHog Retention insight on `app_open`.) |
| `onboarded` | `gave_name` | How many get past the welcome screen |
| `episode_start` / `episode_complete` | `episode`, `replay`, `xp` | Which episodes people start and finish |
| `card_done` | `episode`, `card`, `type`, `clean`, `slips` | How far into an episode people get |
| `episode_exit` | `episode`, `card`, `of` | The card where people quit |
| `episode_rating` | `episode`, `rating` | How people rate each episode |
| `lab_start` / `lab_begin` / `lab_complete` / `lab_exit` | `lab`, `replay` | Which Build labs people open, begin after the "before you start" screen, and finish |
| `lab_step` | `lab`, `step`, `n`, `of` | The step inside a lab where people stop |
| `interest` | `feature` (`master`, `lab_…`) | "I want this" votes |
| `email_signup` | `source` | Who asked to hear about new labs, and from where |
| `share`, `skills_open` | | Sharing and the "What you can do now" sheet |

Events also go to Plausible or Google Tag Manager if one of those scripts is on the page.

## Email signups

The optional "Want an email when new labs open?" box (`src/components/NotifyForm.tsx`) posts to `api/subscribe.ts`,
a Vercel Function that saves the email to Neon Postgres. It needs `DATABASE_URL` in the Vercel project's environment
variables and creates its `subscribers` table on first use. To see the list, run this in the Neon SQL editor:

```sql
select email, source, created_at from subscribers order by created_at desc;
```

## Search (SEO)

- `index.html` holds the home page's title, description, Open Graph / Twitter tags and JSON-LD (Organization, WebSite, WebApplication, Course), plus a short crawlable summary inside `#root` that React replaces on start.
- `scripts/seo-pages.mjs` builds the static guide pages (`/learn-ai/`, `/ai-for-beginners/`, `/learn-ai-from-scratch/`, `/practice-ai/`, `/ai-glossary/`, `/teach-ai/`) and `public/sitemap.xml` from the real lesson and lab content. It runs at the start of `npm run build`; run `npm run seo` to refresh the files in `public/`. Bump `SITE_UPDATED` in it when the pages change meaningfully.
- `npm run indexnow` pings Bing and other IndexNow engines with every URL after a deploy. Its key file sits at the site root in `public/`.

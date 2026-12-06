# Papairo

**Learn, build, master AI concepts step by step**, with Papi, the little origami AI buddy.

Bite-sized, tap-to-play lessons instead of long articles. Each episode is about a minute of short cards
(Papi talking, quick questions, sorting games, a tiny training simulator) and ends with a Papi level-up.

This version covers the full *Learn* journey: **30 episodes in 6 parts**, from "What is AI?" to AI agents.
*Build* and *Master* show as "soon" tabs where learners can vote that they want them.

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
| `interest` | `feature` (`build`, `master`, `lab_…`) | "I want this" votes |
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

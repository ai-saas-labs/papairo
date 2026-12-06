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

`track()` fires these events: `onboarded`, `episode_start`, `card_done`, `episode_exit`, `episode_complete`,
`episode_rating`, `interest` (votes for Build / Master) and `share`. They are forwarded to Plausible, PostHog or
Google Tag Manager if one of those scripts is on the page. Without one, nothing leaves the browser.

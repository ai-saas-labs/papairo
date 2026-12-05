# Papairo

**Learn, build, master AI concepts step by step**, with Papi, the little origami AI buddy.

Bite-sized, tap-to-play lessons instead of long articles. Each episode is about a minute of short cards
(Papi talking, quick questions, sorting games, a tiny training simulator) and ends with a Papi level-up.

This first version covers **Part 1: What is AI?** (episodes 1–5) and only the *Learn* side.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Where things live

| Path | What |
| --- | --- |
| `src/content/part1.ts` | All Part 1 lesson content. Add a part by copying this shape. |
| `src/content/types.ts` | The card types a lesson can use (talk, choice, reveal, insight, multi, sort, order, train, tryModel, recap). |
| `src/cards/Cards.tsx` | How each card type looks and plays. |
| `src/screens/` | Welcome, Journey map, Lesson player, Level-up. |
| `src/state/progress.ts` | Progress, XP and streak, saved in the browser (localStorage). |
| `public/papi/` | Papi poses (happy, excited, curious, thinking, oops, proud, learning, level-up, graduation, building, investigating), cut out from the brand art. |
| `src/styles.css` | Brand colors (top of file) and all styling. |

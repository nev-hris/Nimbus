# Nimbus

A dreamy vertical jumping game for your phone. Bounce from platform to platform while the watercolour sky drifts from day to sunset, into the stars, through dawn and back.

**Live demo:** https://nev-hris.github.io/Nimbus/

![Nimbus screenshots](docs/nimbus.webp)

## Features

- **Endless climb**: the character bounces on its own, you steer left and right, and the edges of the screen wrap around
- **A sky that changes as you rise**: a hand-painted gradient loops from day to sunset, night, starry nebula and dawn
- **Platforms that match the sky**: grass, sand, stone, snow and alien planet tiles, blending into each other between sky bands
- **Gets harder as you go**: wider gaps, narrower platforms, sliding platforms and see-through platforms that break after one bounce
- **Light orbs**: launch you high into the air with a twirl
- **Colours that follow the sky**: the character, orbs and score fade to stay visible against any background
- **Music and sound**: a looping theme song and a landing sound, with a mute button that remembers your choice
- **Best score** saved in your browser (localStorage), with no account needed
- **Online leaderboard**: post your height under a name after each run and see the top 10 climbs
- **Sharp on every screen**: draws at your screen's real resolution, on phones and computers

## Controls

| Device   | Steer                       | Other                     |
| -------- | --------------------------- | ------------------------- |
| Phone    | Hold the left or right side | Tap to start              |
| Computer | Arrow keys or A / D         | Enter to start, M to mute |

## Built with

- [PixiJS](https://pixijs.com) 8.23 (installed from npm)
- [TypeScript](https://www.typescriptlang.org) 7.0
- [Vite](https://vite.dev) 8.4 (dev server and build)
- [Supabase](https://supabase.com) (Postgres) with supabase-js 2.120, for the leaderboard
- Adobe Creative Suite: Photoshop, Illustrator
- HTML, CSS, custom assets
- Deployed to GitHub Pages with GitHub Actions

## Run it locally

```bash
npm install
npm run dev    # http://localhost:5173/Nimbus/
```

`npm run build` creates the production site in `dist/`. Every push to `main` is deployed to GitHub Pages by GitHub Actions.

## Leaderboard

Scores are stored in a Supabase Postgres table and read and written straight from the browser with Supabase's publishable key. Row Level Security only allows reading and adding scores, and the table rejects names over 12 characters and scores outside 1–100,000 m. If Supabase can't be reached, the game plays as normal and the leaderboard shows a short message.

To connect your own Supabase project, run [`supabase/leaderboard.sql`](supabase/leaderboard.sql) in the SQL Editor and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` (see `.env.example`), or as repository secrets for the deploy workflow.

## Project structure

```
src/
├── config.ts     ← every number worth tweaking (speeds, difficulty, sky colours, platform styles)
├── main.ts       ← starts the game: loading, input, camera and the game loop
├── sky.ts        ← the looping sky gradient and its colours
├── player.ts     ← the character: jumping, squash & stretch, poses, twirl
├── platforms.ts  ← platforms and light orbs
├── effects.ts    ← splashes, falling pieces and after-images
├── sound.ts      ← music, landing sound and mute
├── loader.ts     ← shrinks big images to a crisp in-game size
├── utils.ts      ← small helpers (colours, best score, saved name)
├── leaderboard.ts    ← talks to Supabase: load the top 10, send a score
├── leaderboard-ui.ts ← the leaderboard screen and the "send your score" form
├── vite-env.d.ts ← tells TypeScript about the .env values
└── style.css     ← the look of the text screens
public/           ← copied as-is into the built site
├── sky/          ← sky strips 1.jpg … 16.jpg, from the ground upwards
├── audio/        ← theme.mp3 (theme song) and landing.mp3 (landing sound)
├── character/    ← the character's three poses
├── tiles/        ← platform pieces, one folder per style (grass, sand, dirt, stone, snow, planet)
└── logo.png      ← title logo
supabase/leaderboard.sql ← leaderboard table, checks and security rules
docs/nimbus.webp  ← screenshot for this README
.env.example      ← the Supabase settings the build needs
.github/workflows/deploy.yml ← builds and publishes to GitHub Pages on every push
index.html        ← the page: title, game-over and leaderboard screens
vite.config.ts    ← Vite settings (the /Nimbus/ address for GitHub Pages)
tsconfig.json     ← TypeScript settings
package.json      ← packages and the npm run commands
```

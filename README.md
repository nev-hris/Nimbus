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
- **Online leaderboard**: send your height with a name after each run and see the top 10 climbs (Supabase). Your name is remembered, and the game keeps working normally if the leaderboard is offline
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
- [Supabase](https://supabase.com) (Postgres database for the leaderboard, with Row Level Security) via supabase-js 2.120
- HTML, CSS, custom assets
- Deployed to GitHub Pages with GitHub Actions

## Run it locally

You need [Node.js](https://nodejs.org) (version 20.19 or newer; the LTS version is fine).

```bash
npm install     # once: downloads PixiJS, Vite and TypeScript into node_modules/
npm run dev     # starts the game at http://localhost:5173/Nimbus/
```

The page reloads by itself when you save a file.

- **Play on your phone:** run `npm run dev -- --host`, then open the "Network" address it prints (for example `http://192.168.1.20:5173/Nimbus/`) while both are on the same Wi‑Fi
- **Build:** `npm run build` checks the TypeScript and writes the finished site to `dist/`; `npm run preview` plays that build
- **Deploy:** every push to `main` is built and published to GitHub Pages automatically (see `.github/workflows/deploy.yml`)

## Leaderboard setup

The leaderboard needs two values from your Supabase project. Without them the game still works; the leaderboard just says it isn't connected.

1. In Supabase, open **SQL Editor**, paste the contents of [`supabase/leaderboard.sql`](supabase/leaderboard.sql) and click **Run**. This creates the `scores` table, its checks and its security rules.
2. Copy `.env.example` to a new file called `.env` and fill in:

   | Variable | What it is | Where to find it |
   | --- | --- | --- |
   | `VITE_SUPABASE_URL` | Your project's address, e.g. `https://abcd1234.supabase.co` | Supabase project → **Connect** button at the top |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | The public key, starting with `sb_publishable_` | Supabase project → **Connect** (or **Project Settings → API Keys**) |

3. Restart `npm run dev` so Vite reads the new `.env`.

`.env` is in `.gitignore`, so it never goes to GitHub. For the live site, the same two values are saved as repository secrets (**Settings → Secrets and variables → Actions**) and the GitHub Actions workflow passes them to the build.

**Is it safe to put the key in browser code?** Yes, that's what the publishable key is for. It only lets visitors do what the database rules allow: read scores and add new ones. Nobody can edit or delete scores, and the database rejects names over 12 characters and scores outside 1–100,000 m. Someone could still send a made-up score directly, since there are no accounts or server-side replay checks; good enough for a portfolio game, not for prizes.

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
supabase/leaderboard.sql ← database table, checks and security rules (run once in Supabase)
docs/nimbus.webp  ← screenshot for this README
.env.example      ← template for your own .env (Supabase URL + publishable key)
.github/workflows/deploy.yml ← builds and publishes to GitHub Pages on every push
index.html        ← the page: title, game-over and leaderboard screens
vite.config.ts    ← Vite settings (the /Nimbus/ address for GitHub Pages)
tsconfig.json     ← TypeScript settings
package.json      ← packages and the npm run commands
```

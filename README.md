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
- **Sharp on every screen**: draws at your screen's real resolution, on phones and computers

## Controls

| Device   | Steer                       | Other                     |
| -------- | --------------------------- | ------------------------- |
| Phone    | Hold the left or right side | Tap to start              |
| Computer | Arrow keys or A / D         | Enter to start, M to mute |

## Built with

PixiJS 8.23, JavaScript (ES modules), HTML, CSS, custom assets

## Run it locally

The game loads images and sound, so it needs a small local server (opening `index.html` directly won't work).

1. Open the folder in [VS Code](https://code.visualstudio.com) with the **Live Server** extension
2. Right-click `index.html` → **Open with Live Server**
3. To play on your phone, open the same address with your computer's IP (for example `http://192.168.1.20:5500`) while both are on the same Wi‑Fi

## Project structure

```
js/
├── config.js     ← every number worth tweaking (speeds, difficulty, sky colours, platform styles)
├── main.js       ← starts the game: loading, input, camera and the game loop
├── sky.js        ← the looping sky gradient and its colours
├── player.js     ← the character: jumping, squash & stretch, poses, twirl
├── platforms.js  ← platforms and light orbs
├── effects.js    ← splashes, falling pieces and after-images
├── sound.js      ← music, landing sound and mute
├── loader.js     ← shrinks big images to a crisp in-game size
└── utils.js      ← small helpers (colours, best score)
assets/
├── sky/          ← sky strips 1.jpg … 16.jpg, from the ground upwards
├── audio/        ← theme.mp3 (theme song) and landing.mp3 (landing sound)
└── logo.png      ← title logo
Character-assets/ ← the character's three poses
PNG/Ground/       ← platform tiles
docs/nimbus.webp  ← screenshot for this README
index.html        ← the page, title and game-over screens
style.css         ← the look of the text screens
```

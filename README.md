# 旧钟表铺 — The Old Clock Shop

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Woewen/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Woewen/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A small, complete, original point-and-click adventure that runs in desktop Chrome from static files — no install, no network, no build step. Open `game/index.html` and play.

Dusk in a clockmaker's shop. The old clockmaker's grandfather clock has been stopped for three years. Click the drawer, the clock and the cat on the windowsill; find the brass key, open the clock, fit the missing gear, wind it up — and hear it tick again.

## How to play

- **Click a hotspot** — the grandfather clock, the workbench drawer, and the cat on the windowsill all glow. Hovering shows what they are.
- **Click the clockmaker** — he talks, and what he says changes as you make progress.
- **Click an inventory item** — select it, then click a hotspot to use it there. Using the wrong thing only earns a gentle hint, never a dead end.
- **Win** — fit the gear, wind the clock, and the shop fills with chimes. Click “再玩一次” to play again.

## The puzzle

Drawer → brass key → open the clock → find the gear inside → fit the gear → wind the clock → it ticks again. The cat gives a hint at every step if you ask it.

## Files

- `game/index.html` — the page; `game/src/` holds one job per file: `config` (tuning and lines), `random` (seeded numbers), `world` (the puzzle state machine), `hotspots` (hit tests and glow), `dialogue` (the dialogue box), `inventory` (the item strip), `render` (all the canvas painting), `input` (mouse and keyboard), `shots` (staged screenshots), `main` (boot and loop).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — local static server for testing (`node serve.ts`, then http://localhost:8080).
- `shots.json` — the four staged screenshots and the `?shot=` scenes behind them.

All art is drawn on canvas in `render.js`. No external images, fonts, or network requests.

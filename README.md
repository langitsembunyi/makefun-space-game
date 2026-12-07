# NOVA DRIFT: Artifact Run

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/langitsembunyi/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/langitsembunyi/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An entry for the [make.fun space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

A space exploration game for the browser. Fly a lone ship through a 6400×6400
sector, scan five planets, land to recover their artifacts, mine ore, fight
guardian drones, and bring all five artifacts home to the beacon.

## Play

- **WASD / Arrows** fly · **Mouse** aim · **Click / Space** fire
- **E** land / take off · **P** pause · **M** mute
- Fly close to a planet to scan it. Land slowly to collect its artifact,
  mine ore, repair your hull, and buy upgrades. Every find is written to the
  discovery log. Return all 5 artifacts to the home beacon to win; lose your
  hull and the run ends.

Open `game/index.html` in a desktop browser — it plays fully offline, no
build step, no network requests.

## Layout

- `game/index.html` — page, styles, overlays
- `game/js/logic.js` — pure rules: economy, damage, win, score
- `game/js/world.js` — sector, entities, run state, discovery log
- `game/js/update.js` — flight, combat, scans, pickups
- `game/js/landing.js` — surface panel: collect, mine, repair, upgrades
- `game/js/render.js` — canvas drawing and HUD
- `game/js/audio.js` — procedural WebAudio sound effects
- `game/js/main.js` — screens, input, main loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`

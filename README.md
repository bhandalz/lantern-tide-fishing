# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bhandalz/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bhandalz/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — one pier, one lantern, a whole day of fish. An original
dusk fishing game: charge and cast into three spots, read nibble from bite,
then fight the fish on a tension line that snaps if you reel through its
runs. Twelve original species answer to spot, depth, bait and the hour —
the rare ones only rise at dusk. Sell the basket at Mabel's Tackle Shop,
upgrade rod and line, and fill the catch log before the lantern is lit.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests: plain HTML, CSS and canvas 2D, with
every sound synthesized in WebAudio.

## How to play

- **Hold mouse / Space, release** — charge and cast (power sets distance and lure depth)
- **Click / Space on the plunge** — strike. Small dips are nibbles; striking early spooks the fish
- **Hold to reel, ease off on runs** — the tension bar is the whole fight; red means snap
- **A / D** — lean the rod against the fish's drift
- **1 / 2 / 3** — Sunlit Shallows, The Kelp Bed, Deep Channel
- **Q / W / E** — worm, shrimp, brass lure · **L** catch log · **S** tackle shop

A day runs 06:00–20:00 in six minutes; dusk (from 17:30) wakes the Paper
Koi, Moon Lanternfish and The Dusk King.

## Files

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config.js` (species, spots, baits, gear, tuning), `world.js` (the pure
  simulation: cast, nibble/bite, tension fight, shop, log), `render.js`
  (dusk sky, pier, underwater cutaway, HUD, panels), `audio.js`
  (synthesized waves, reel and catch sounds), `shots.js` (screenshot
  staging) and `main.js` (input and the fixed-step loop).
- `tools/eval.mjs` — a bot that plays whole days against `world.js` and
  reports catch rate, snap rate and coins/day; `tools/eval-log.txt` is the
  ten-iteration tuning record (reading bot 96% catch vs mashing bot 17%).
- `screenshots/` — four real renders: a trout mid-run, a nibble at dusk,
  a counted Moon Lanternfish, and the tackle shop.
- `main.ts` — hands the game in with `buildDossier` from
  `vendor/makefun-game.ts` (the kit's copy, unchanged).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>

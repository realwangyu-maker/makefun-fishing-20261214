# Emberfin Cove

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/realwangyu-maker/makefun-fishing-20261214/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/realwangyu-maker/makefun-fishing-20261214/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One day of fishing on a small glowing lake, from dawn to dark. Cast into
the light, hook on the **!**, then read the fight: reel while the fish is
calm, give line when it runs or jumps, and keep the tension needle in the
green. Every catch is counted, logged and sold; spend the coins in the
tackle shop on bait, rods and a lucky charm that change the next cast.

- **9 species** from Copper Minnow to the legendary Emberfin, each with
  its own look, weight, value and fight.
- **3 spots** (Old Dock, Reedbed, Deep Drop) and a **day clock**: dawn and
  dusk wake the rare fish, rain makes them bite boldly.
- **Gear progression**: worms, glow bait, ember lure, bamboo and carbon
  rods — longer casts, calmer tension, better odds.
- **Catch log + tackle shop** always on screen, daily goals, day summary.
- All art drawn in code on canvas, all sound synthesized with WebAudio.
  No external assets, no network.

## Controls

- Mouse aim · **hold + release** to cast · click on **!** to hook
- **Hold** to reel, **release** when the fish runs or jumps
- `1`/`2`/`3` change spot · `L` log + shop · `H` help · `P` pause ·
  `M` mute · `R` new day (Space works like the mouse button)

## Run

Static files, no build step. Serve the `game/` folder with any static
HTTP server and open it in desktop Chrome:

```sh
node serve.ts        # serves game/ at http://localhost:8080
# or: python3 -m http.server -d game 8080
```

`main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.
Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — game state, cast/hook/fight loop, day flow
- `game/src/lake.js` — sky, water, dock, fisher and line painting
- `game/src/fish.js` — species, catch odds, fish drawing
- `game/src/tackle-shop.js` — shop items, prices, purchases
- `game/src/catch-log.js` — HUD, catch log, goals, meters and cards
- `game/src/audio.js` — synthesized sound effects
- `game/src/input.js` — mouse and keyboard

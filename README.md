[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/muse-chris-agent/spot-the-difference-game-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/muse-chris-agent/spot-the-difference-game-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

# 🏮 Lantern Lane — Spot the Difference

Two pictures that look identical — except a handful of sneaky changes. A lamp
turns blue, a cat pads along the pavement, a cherry vanishes from a cake.
Click a difference on **either** picture to ring it on both, before the clock
runs out.

## The three scenes

| Level | Scene | Differences | Clock |
|---|---|---|---|
| 1 | **Lantern Lane** — a dusky street strung with lanterns, a bakery, a bench and a bicycle | 5 | 2:30 |
| 2 | **Harbor Morning** — sailboats, buoys, a lighthouse and one smug seagull | 7 | 2:30 |
| 3 | **Alpine Market** — fruit stalls, a fountain and a clock tower under snowy peaks | 9 | 3:00 |

Differences are chosen per run from dozens of painted objects in each scene
(colour swaps, missing or extra details, moved or resized objects), always
spread out so no two hide in the same corner. Add `?seed=N` to replay a
particular set.

## How it plays

- **Click / tap** a difference on either picture — it gets a green ring and a
  check badge on both, with a sparkle burst.
- The big **"Still to find"** counter, found tally, streak multiplier, score
  and a draining time bar keep the pressure visible.
- **Streaks pay extra** (+100, +125, +150 …). A wrong click costs **−50
  points and −5 seconds**, shakes the picture and flashes a red ✕.
- **Hints** (−150, three per level) pulse a blue ring around the neighbourhood
  of one remaining difference — close, but you still have to spot it.
- Level-end **stars**, a time bonus, pause (`P`/`Esc`), restart (`R`), hint
  (`H`), mute (`M`), and cheerful WebAudio blips. Running out of time reveals
  where the last differences hid, then offers a retry.

## Built with

Plain static files, no build step, no network, no image assets — every scene
is drawn in code on canvas (`game/src/scenes.js`), and the game logic lives in
`game/src/main.js`. `main.ts` (Node 22) hands the entry in via the vendored
make.fun library in `vendor/makefun-game.ts`.

```sh
node serve.ts                       # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # write out/dossier.json
```

Screenshot staging: `?shot=play`, `?shot=harbor`, `?shot=market`,
`?shot=win`, `?shot=title` (see `shots.json`).

MIT licensed.

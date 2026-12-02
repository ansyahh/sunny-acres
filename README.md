[![make.fun competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/ansyahh/sunny-acres/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/ansyahh/sunny-acres/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sunny Acres — Kebun Mentari

An original gardening game built for the [make.fun "Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

Grow a garden through one season of Spring — 30 days, 20 seconds a day. Plant seeds, water them with the can so they grow twice as fast, and harvest ripe crops for coins. Carrots are quick, pumpkins pay best — but only if the season lasts long enough.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static HTTP server). No network needed — everything is local.

- **Plant:** pick a seed with keys `1`–`4` (or click a seed row to buy more for 2 coins), then click an empty bed
- **Water:** press `Q` for the watering can, then click a bed — watered crops grow 2× faster until the day ends
- **Harvest:** press `H` for harvest mode, or click a crop marked READY — ripe crops pay coins into your harvest inventory
- **Seasons:** the calendar at the top tracks the Spring season (Day X of 30); the season ends after day 30 with a summary of your harvest
- **Restart:** press `R` for a fresh season; `M` mutes the sound

## Crops

| Crop | Grow time | Pays |
| --- | --- | --- |
| Tomato | 3 days | 6 coins |
| Carrot | 2 days | 4 coins |
| Pumpkin | 5 days | 12 coins |
| Sunflower | 4 days | 9 coins |

Every crop shows five growth stages on its bed — seed, sprout, growing, bushy, ready — and the gardener walks the beds with the watering can in hand.

## Layout

- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the game page (plain static files, classic scripts, no build step)
- `game/src/crops.js` — the crop catalogue and per-crop, per-stage canvas art
- `game/src/state.js` — the rules: days and seasons, planting, watering, harvesting, buying seeds
- `game/src/render.js` — all drawing: beds, HUD, seed and harvest inventory, season calendar, gardener
- `game/src/input.js` — keyboard and mouse controls
- `game/src/audio.js` — WebAudio synth sounds (plant, water, harvest, day end)
- `game/src/main.js` — the game loop, `?shot=` screenshot scenes and the `?test=1` self-test
- `screenshots/` — 4 real renders of the game: title, early planting, mid-season growth, harvest

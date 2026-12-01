# Emberwild — Survive the Hollow Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Lethang03/survival-game-makefun/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Lethang03/survival-game-makefun/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberwild** is an original top-down survival game on a living island: **gather
wood, stone and berries, craft an axe, a campfire and a lean-to — then hold the
firelight through three nights while the gloomwolves hunt.** Survive to the
dawn of day 4 and the Hollow lets you go.

## How to play

- **Move** — WASD / arrow keys, or click anywhere on the island to walk there
- **Gather** — hold **E** near a pine, rock, berry bush or glowcap; or click
  one and your survivor walks over and works it. An axe gathers twice as fast.
- **Attack** — **Space** swings your axe at wolves in front of you
- **Eat** — **Q** eats a berry (+18 food), **F** eats a cooked meal (+45 food, +10 HP)
- **Craft** — **1** Woodaxe (2 wood) · **2** Campfire (5 wood + 3 stone) ·
  **3** Lean-to (8 wood) · **4** Cooked meal (3 berries), or click the buttons
- **P** pause · **M** mute · **R** play again after a run ends

## The survival loop

- **Day (50s)** — the island is safe. Gather, craft, and eat. A campfire
  costs wood you could spend on a shelter; a meal costs berries you could
  save for hunger. Every choice spends one resource to save another.
- **Night (40s)** — gloomwolves spawn at the island's edges and hunt you.
  They keep their distance from campfire light and burn inside its glow, so
  the fire you built by day is the wall you hide behind at night. At dawn
  the survivors burn away and you score for the night lived through.
- **Hunger** drains all the time and faster at night; an empty belly eats
  your health. Resting near a lean-to heals you. Rain comes and goes;
  fireflies drift after dark.
- **Win** — survive 3 nights to see the dawn of day 4. **Lose** — torn apart
  by wolves, or starved in the dark. Score counts nights lived, resources
  gathered, things crafted and wolves driven off.

## The game

- One original island, drawn entirely in code (no images): pines, rocks,
  berry bushes, glowcaps, drifting clouds, rain, fireflies, and a day-night
  cycle that turns the same clearing from green morning to gold dusk to
  fire-lit dark.
- Title, pause, win and game-over screens; a HUD with health and hunger
  bars, a day/night dial, score, inventory and crafting buttons in the same
  art as the world; floating pickup text, particles, knockback and a best
  score kept between visits.
- All sounds are synthesized live with WebAudio (chops, pickups, crafting,
  growls, dawn chimes — no audio files). No network requests: the game runs
  fully offline from its own files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. No build step: `game/`
is plain static files.

## Layout

- `game/index.html`, `game/style.css` — page and frame
- `game/src/config.js` — tuning numbers, craft costs and scoring
- `game/src/random.js` — seeded random source for the island
- `game/src/world.js` — the island: resources, day/night, wolves, crafting, win/lose
- `game/src/input.js` — keyboard, mouse and one-shot actions
- `game/src/render.js` — all canvas drawing: island, creatures, firelight, HUD, screens
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — screenshot staging (plays the real game state)
- `game/src/main.js` — game loop and screen state machine
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game: night attack, gathering,
  camp built, dawn victory

---

<sub>Entered on [make.fun](https://make.fun/?ref=15dh68ty&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>

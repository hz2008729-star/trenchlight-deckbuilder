[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hz2008729-star/trenchlight-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hz2008729-star/trenchlight-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# 🏮 TRENCHLIGHT — a deep-sea roguelike deckbuilder

Built for the make.fun bounty
["Make the best roguelike deckbuilder game"](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
(best-roguelike-deckbuilder-game-20261212-1600).

You are a brass-helmet diver with one lantern, descending a trench of glowing
creatures. Seven rooms down waits the Leviathan Eye, the Trench God.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no dependencies.
Mouse: click cards and targets. Keys 1–9 play cards, Space ends the turn.

## The game

- **Branching descent map** — 7 rows of battles, elites, oxygen rests,
  wreck chests and deep events, ending at the boss.
- **28 cards in three schools** — Tide (Undertow stacks that tick through
  Block, detonation, spread), Lantern (Glare: enemies take +50% damage,
  big Block), Oxygen (draw, energy, healing, risky zero-cost chains) —
  plus powers, exhausts and upgrades.
- **11 creatures with readable intents** — every enemy shows a big coloured
  intent badge (attack / block / buff / curse / ink / summon / charge);
  elites summon, reflect and charge torpedoes; the boss fights in 3 phases.
- **8 relics** that change how the deck plays, 4 two-choice events,
  rest sites (heal or upgrade), card rewards after every fight.
- Synthesised WebAudio sound, seeded runs (`?seed=`), deterministic
  screenshot scenes (`?shot=combat|map|reward|boss`).

## Layout

- `game/src/cards.js` — all card definitions as effect data
- `game/src/enemies.js` — creatures and intent patterns
- `game/src/relics.js` — relics and events
- `game/src/state.js` — run state and the combat engine (pure, testable)
- `game/src/render.js` — all Canvas drawing
- `game/src/main.js` — boot, input, screenshot scenes
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes dossier)

MIT licensed.

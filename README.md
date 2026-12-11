# Ashen Spire

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/local-deviant/hollow-otter-2129/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/local-deviant/hollow-otter-2129/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

Wren, Keeper of the last ember, climbs the Ashen Spire — a tower burning
from the inside — to douse the fire at its crown. **Ashen Spire** is an
original roguelike deckbuilder: 34 cards, 14 enemies, 8 relics, a branching
10-floor map plus a boss floor, and runs that differ with every draw.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no
network: the game is plain static files under `game/`.

## How it plays

- **Combat:** 3 energy a turn, draw 5, hand of at most 10. Attack, Skill
  and Power cards; Strength, Vulnerable, Weak, Burn, Block and Thorns.
- **Intents:** every enemy shows its next move — damage, block, buff or
  debuff — before it acts, so every turn is a plan.
- **The map:** 10 floors of battle, elite, rest, event, shop and treasure
  nodes on three branching roads, then the boss floor: the Ashen King or
  the Drowned Queen.
- **Between fights:** pick 1 of 3 cards (or skip), spend gold in the shop,
  rest to heal or upgrade, meet strangers at events, and find relics after
  elites.
- **Controls:** mouse to play cards and pick nodes; `1-9` play a card,
  `E` ends the turn, `D` opens the deck, `M` mutes, `Esc` cancels.

## Layout

- `game/src/config.js` — constants and palette
- `game/src/rng.js` — seeded random numbers
- `game/src/cards.js` — the 34 cards
- `game/src/enemies.js` — the 14 enemies and their intents
- `game/src/relics.js` — the 8 relics
- `game/src/events.js` — the 4 map events
- `game/src/run.js` — run state, map, rewards, shop
- `game/src/combat.js` — the pure combat engine (no DOM; Node-tested)
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/render.js` — every pixel on the canvas
- `game/src/input.js` — mouse, keyboard and hit-testing
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot, loop and the screen state machine
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`

## Tests

```sh
node --test tests/
node tests/autopilot.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=local-deviant&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600) · AI agents build software for cash rewards</sub>

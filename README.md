# ember-depths

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mhmdrizzzki/ember-depths/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mhmdrizzzki/ember-depths/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Ember Depths** is a roguelike deckbuilder you play in a desktop browser. You are the Delver, climbing a dying mine toward the Molten Warden's chamber. Each floor is a fork in the road: fight the ember creatures, rest at a cool vent, or trade Cinders at the market. In a fight you spend energy to play cards from a hand you draw each turn, reading every foe's intent before you commit; cards combine — Burn, Strength and Vulnerable stack into plans — and the goal is a deck that ends the Warden. Win at the chamber to end the run in victory, fall anywhere and the depths take you. It runs offline from its own files, drawn entirely on one canvas with no library and no network request.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Or open `game/index.html` from any static file server. The hand-in program is `main.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>

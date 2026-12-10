# Nine Ridges — When the Mountain Calls

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/shelbyxxx1/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/shelbyxxx1/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original, single-life ASCII roguelike about crossing a seeded mountain pass — and surviving what it becomes on the way home. Nine connected regions, one truthful clue, terrain-dependent encounters, and gear that changes where you dare to go. Completing your one quest unleashes an avalanche, flooded lowlands, spreading fog, and a stronger storm; the summit is only halfway.

## How to play

- Move with **arrow keys**, **WASD**, or **hjkl**. Bump an enemy to strike; **.** or **Space** waits. Gear and rations collect automatically; **g** also collects.
- An ordinary encounter offers **1** strike, **2** brace (halve the next hit; next strike +2), **3** throw a stone (ranged damage, but draws other enemies), and **4** climb adjacent high ground. Pine cover reduces incoming damage; high ground improves strikes and defense.
- **Shift+H** or **?** opens help; **Escape** closes it. **R** retries the same seed from the beginning; **N** creates a new seed. There are no saves: death ends the run and reports its cause, progress, and score.
- Follow the permanent **TRUE CLUE**: recover the relic, break the curse shrine, or defeat the crown beast. Crampons gate ice; rope spans gaps; the lantern protects against fog; the ember charm resists fire and chill. The optional shield softens rockfall and improves bracing.
- Completing the quest grants one 12 HP respite and restores stamina; then the pass changes. Find an unburied route back to **region 1**, then step onto **<** to escape. Wind and rockfall are announced a turn in advance; shelter in trees or move away from falling stone.
- Wolves return stronger in the storm; surviving goats and wraiths grow more dangerous. Defeated goats and wraiths stay down, so clearing a route on the way out can save your return.

## Run it

No dependencies, downloads, build tools, or external assets are needed. Serve `game/` with a local static server, then open its `index.html` in Chrome:

```sh
python3 -m http.server 8123 --directory game
```

Open `localhost:8123/index.html?seed=12345`. The same numeric seed produces the same world, quest, true clue, gear, and enemies. The optional `scene=cover`, `scene=encounter`, `scene=return`, and `scene=end` parameters stage deterministic, playable states in the same engine, not separate illustrations.

To create the hand-in directory using Node's built-in TypeScript support (Node 22.18+ or Node 24):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` and calls the unchanged make.fun library to write `dossier.json`. If the environment variable is unset, it writes inside `/output` without removing the output directory. All art is original ASCII and CSS; there are no external assets or network requests in the game.

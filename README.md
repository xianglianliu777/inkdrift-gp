[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/xianglianliu777/inkdrift-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/xianglianliu777/inkdrift-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entered in the make.fun bounty: https://make.fun/bounty/best-kart-racer-game-20261222-1600

# INKDRIFT GP 《墨迹卡丁》

**WRITE. STEAL. BOOST.**

**Draw the racing line. Then steal it.**

A pseudo-3D arcade kart racer on a rice-paper scroll: 侠客 swordsmen
drive real karts through ink-wash mountains. Drift a marked bend to
**write** your racing line in ink, ride it next lap for **+12%** top
speed — or carry a vermilion seal, cross a rival's line and stamp it:
everything beyond the stamp is **stolen**, and becomes yours to boost on.

原创伪 3D 卡丁车竞速：赛道是一幅展开的水墨长卷，侠客车手开真赛车，
漂移写线，持印夺线，沿线加速。

## The race flow 一局流程

1. **Grid & countdown** — 8 karts on the paifang start grid, 3 laps,
   first across the finish wins. Grand Prix vs 7 named AI rivals, or
   solo Time Trial.
2. **Lap 1 — WRITE.** Eight marked bends glow vermilion at the edges.
   Sustained drifting (~0.35s) inside one commits your ink racing line
   to the paper (**LINE WRITTEN**). One live line per racer per bend;
   rewriting fades the old one. Lines are owner-coloured with white
   ownership ticks and kart numbers.
3. **Lap 2 — BOOST or STEAL.** Ride within half a kart width of your
   own line for **YOUR LINE +12%** top speed (shared 1.20× cap with
   drift boost). Or hunt the six seal points: carry one seal
   (**SEAL READY**), cross a rival's line and press **E**
   (**PRESS E TO STEAL**) inside a ±0.25s window — the red-gold 夺
   stamp anchors at the crossing, the head stays with its author, the
   tail beyond the stamp changes owner and locks with a gold stripe.
   One steal per written line; crumbs too short are refused.
4. **Final lap — the campaign decides.** Seal points refresh every lap;
   the command tent, beacon and wet bridge (below) swing the last lap.
5. **Finish — steal report.** Standings, best lap, and a top-down
   **夺线战报墨图**: every ink line in its owner's colour and a red 夺
   stamp at each steal crossing, with real accumulated steals and line
   distance. Rematch in one click.

**All eight racers play the same game.** The seven AI 侠客 drift-write
their own lines, ride them, hunt seal points, aim across the longest
stealable rival line, and steal under exactly the same rules.

## Campaign nodes 战役节点

- **挂印先锋 FIRST SEAL SPRINT** — first kart to grab each seal point
  each lap gets a 1.8s boost, a seal floating overhead and a vermilion
  trail. Seal points sit off the ideal line: detour, or hold the line?
- **帅帐夺印 COMMAND SEAL** — a command tent （帅帐） guards the final
  bend. First to take its great seal each lap steals next time for
  free, with a longer exit boost.
- **烽火传令 BEACON CATCH-UP** — the beacon tower （烽火台） on the
  harbour straight lights for karts trailing the leader, granting
  catch-up fire so the pack never dies.
- **断墨桥 WET INK BRIDGE** — the stone arch bridge is a wet-ink zone:
  no line writing, no line bonus, and everyone slides. A breathing
  point in the lap rhythm.

## The circuit

1,284 curved, elevated segments on rice paper — paifang start gate,
pagoda sweeper, Wet Ink Bridge, pavilion climb, village esses,
hairpin, beacon straight, and the final bend under the command tent.
Ink-wash mountains, mist, willows, lanterns and vermilion distance
markers are all procedural. Live HUD: lap/position, carried-seal and
steal prompt, campaign-node panel, minimap with painted lines, speed.

## Controls

| Input | Action |
|---|---|
| ↑ / W | Accelerate |
| ↓ / S | Brake |
| ← → / A D | Steer |
| Space + steer | **Drift — WRITE your ink line** (release to boost) |
| **E / F** | **STEAL 夺线** (cross a rival line carrying a seal) |
| Mouse hold | Steer toward the held side + accelerate; buttons clickable |
| 1 / 2 | Grand Prix / Time Trial from the menu |
| Enter | Start Grand Prix / rematch |
| P / Esc | Pause |
| R | Restart race |
| M | Mute |

## Run it

Static files only, offline, no build step, no libraries, no assets,
no network requests — everything is drawn in Canvas 2D and synthesized
in code:

```sh
node serve.ts          # then open http://localhost:8080
# or open game/index.html directly in a desktop browser
```

## Hand it in (make.fun entry)

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` via `buildDossier` from the vendored, unmodified
`vendor/makefun-game.ts`. Outside the grader:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

```
game/index.html          page shell + canvas; loads the modules below
game/js/core.js          track construction, landmarks, race state/reset
game/js/ink-lines.js     bend zones, recordDriftLine / sampleLineAt /
                         ownerAt, line rendering sync, fading rewrites
game/js/seal-steal.js    detectLineCrossing (sign-change + interpolation,
                         sub-stepped), splitOwnership, executeSteal,
                         applyLineBoost (+12% own-line speed)
game/js/campaign-nodes.js FIRST SEAL SPRINT, COMMAND SEAL tent,
                         BEACON CATCH-UP, WET INK BRIDGE
game/js/rivals.js        AI: chooseRacingLine, drift-writing,
                         attemptSealSteal under the same rules
game/js/audio-input.js   WebAudio-synthesized engine/beeps; keyboard+mouse
game/js/update.js        simulation: driving, writing, nodes, laps
game/js/render.js        scroll renderer: ink lines, 夺 stamps, tent,
                         beacon tower, bridge, 侠客 karts, scenery
game/js/ui.js            HUD + steal prompt, menu, steal-report finish,
                         main loop, screenshot poses (incl. split-screen)
main.ts                  entry hand-in: copies game/ + screenshots/, dossier
serve.ts                 tiny static server for local play
shots.json               screenshot poses (?shot=start|play|drift|end)
screenshots/             4 real in-browser renders; 1-start.jpg is cover
vendor/makefun-game.ts   kit library, copied unchanged
```

The eight game modules are classic scripts sharing one global scope,
split by responsibility. Screenshot poses (`?shot=…`) only place real
game state — menu over the grid, a causal split-screen (lap 1 writing
the line / lap 2 riding it at +12%), the 帅帐 steal at the final bend,
the P1 finish with steal report — so captures are genuine renders.

## License

MIT — see `LICENSE`.

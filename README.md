# GREYHOOK FERRY HALL: skip the night-shift dockers against the harbourmaster's four — guard the button or throw takeout weight before the tide gate shuts in the fog

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/AstraNex325/greyhook-tide-gate/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/AstraNex325/greyhook-tide-gate/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Six ends of curling on a sheet laid through a retired ferry hall. You skip
the night-shift dockers (amber stones) against Harbourmaster Venn's four
(teal). Four stones a side each end, hammer and blank-end rules, a hog
line that removes short stones, and a shot book recording every throw.

The hall fights back. The tide gate over the east glass winds shut all
match (`ferryGateClock`): fog thickens, the ice runs slower, and sweeping
costs more crew stamina the thicker the fog gets
(`tideFogStaminaCost` — the panel states the price in a full sentence).
Before your last stone of a key end you must make the skip's call
(`lastStoneDecision`): GUARD the button or throw TAKEOUT weight, each card
printing its price in stamina, gate minutes, fog and score consequence,
charged the moment you choose. Between ends the crew tends the ice
(`iceCareChoice`): scrape the frost, re-pebble for curl, or open the gate
vents to clear fog at the cost of rough ice.

## How to play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and
visit http://localhost:8080. No network requests, no libraries.

- Mouse or arrow keys aim the line; W/S set weight; A/D set curl.
- SPACE or click throws the stone.
- Hold S or the mouse button while your stone slides to sweep: brooms
  straighten the line and carry it further, priced by the fog.
- Keys 1/2 answer the last-stone call; 1/2/3 choose ice care; R restarts.

## Layout

- `game/src/main.js` — match flow and deterministic `?shot=N` scenes.
- `game/src/ferryGateClock.js` — tide gate clock, fog, ice slowdown.
- `game/src/tideFogStaminaCost.js` — fog-priced sweeping stamina.
- `game/src/lastStoneDecision.js` — guard vs takeout choice cards.
- `game/src/iceCareChoice.js` — between-ends ice care.
- `game/src/harbourmasterSkip.js` — Venn's shot calling.
- `game/src/physics.js`, `scoring.js` — sliding, collisions, counting,
  hammer, blank ends, and the `shotRecorder` shot book.
- `game/src/renderSheet.js`, `renderHud.js` — hall, sheet, panel, cards.
- `main.ts` hands the game in; `vendor/makefun-game.ts` is the kit copy.

MIT licensed. An original game: its own hall, crews, names and art.

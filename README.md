# INKCURL

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Hsbn47/inkcurl/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Hsbn47/inkcurl/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Curling where you see what the sweep saved. After every stone the review draws two paths on the same ice: the one your brooms made, and the one the same stone takes when nobody sweeps. If the second one ends in a guard, that was a SWEEP SAVE.

![INKCURL: the last stone of end 3 slides past a guard, and a dashed line shows where it hits without sweeping](screenshots/1-cover.jpg)

- A full match from above: sixteen stones an end, hammer, steals, blank ends, extra ends and guards that are safe until five stones are thrown.
- One set of physics moves the live stone, the unswept twin and the computer's plans. Sweeping cuts friction and curl together, so the stone goes straighter and further.
- Play a friend on one computer, or a computer captain who sets guards, draws, hits and calls its own brooms.
- Brush Lab: twelve drills with the release locked, so only the sweep is yours. A test proves each one fails without sweeping, fails with too much, and forgives 0.15 seconds either way.

| Do this | With |
| --- | --- |
| Point the line at a spot | Mouse, or up, down, A and D (Shift for small steps) |
| Set the power | Drag back, or left and right |
| Throw | Let go, or Enter |
| Turn the handle | Q and E |
| Sweep | Hold the mouse or Space while the stone slides |
| Review the last stone | R |
| Sound, menu | M, Esc |

## Run it

```sh
node serve.ts               # play at http://localhost:8080
npm test                    # physics, rules, labels and all twelve drills
node tools/shoot.mjs        # retake the screenshots (needs Playwright)
node tools/find-drills.mjs  # look for a new set of lab drills
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

`game/src/physics` moves the stones, `rules` keeps the match, `skip` is the computer captain, `replay` makes the unswept twin and is the only place a label comes from, `lab` holds the drills and their proof, `view` draws the ice and `ui` the words. `game/src/game.js` is the flow of play. `moments.js` replays the seeded matches in the screenshots.

Stones and curl are drawn larger than on a real sheet so both read from above.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>

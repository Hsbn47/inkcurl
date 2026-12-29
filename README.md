# INKCURL

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Hsbn47/inkcurl/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Hsbn47/inkcurl/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Curling where you see what the sweep saved. After every stone the review draws two paths on the same ice: the one your brooms made, and the one the same stone takes when nobody sweeps. If the second one ends in a guard, that was a SWEEP SAVE.

![INKCURL: two blue sweepers scrub the ice in front of a stone that curls into the house, and a dashed line shows it hitting a red guard without the sweep](screenshots/1-cover.jpg)

- A full match from above: sixteen stones an end, hammer, steals, blank ends, extra ends and guards that are safe until five stones are thrown.
- One set of physics moves the live stone, the unswept twin and the computer's plans. Sweeping cuts friction and curl together, so the stone goes straighter and further.
- Players, stones, crowd and rink are 3D shapes grown in code and lit by up to twenty shadow-casting lamps in a WebGL 2 renderer of our own. No library, no model files, no network.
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

| Folder in `game` | Job |
| --- | --- |
| `physics` | Throw simulation, friction and curl, stone contact, sweeping, and turning an aim into a release |
| `rules` | The match, the score of an end, the free guard zone |
| `replay` | The unswept twin of every throw, and the only place a shot label comes from |
| `lab` | The twelve drills, what each asks for, and the proof each one passes |
| `skip` | The computer captain |
| `solid` | Everything 3D: the shapes, the people and their poses, the stone, the hall, the finale, and the lamps that light them |
| `view` | The ice, the paths, the sheet map and the camera, and where the sweepers stand |
| `ui` | Scoreboard, result card and menu |

`game-flow.js` runs the turns. `picture-moments.js` replays what the screenshots show. Three come from one seeded match between two computer captains, except for the cover's throw: a script aims, throws and sweeps that one through the player's controls, and everything after it follows from the game. The third picture is drill 11 of the Brush Lab. The script solves the ten before it first, each drill with its own proven sweep, so the progress it shows is earned.

Stones, sweepers and curl are drawn larger than on a real sheet so both read from above.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>

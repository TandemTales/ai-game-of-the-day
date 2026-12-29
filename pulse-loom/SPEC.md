# Pulse Loom

Perform a chart of 126 single notes over 128 beats at 112 BPM. Strike a jewel
when it crosses the gold line. D, F, J and K stay in place, and touching a
lane follows the same perspective as the track. The jewel colors shift one
lane to the right every 32 beats. A three-beat cue previews the next alignment.
Each movement also has its own unranked rehearsal with four beats to get ready.

## Runtime

| File in `assets/js` | Responsibility |
| --- | --- |
| `logic.js` | Chart, rehearsal sections, judgment windows and scoring |
| `audio.js` | Web Audio scheduling, latency and playback state |
| `render.js` | Track projection, touch targeting, notes, cues and feedback |
| `conductor.js` | Stage lighting, scenic transitions, thread anchors and portrait rotation |
| `poses.js` | Generated Blender attachment points and sheet geometry |
| `balcony.js` | Optional WebGL character and pose timing over HTTP |
| `game.js` | Input, pause, clock, preferences, results and leaderboard |

The classic scripts share `window.PL` and work directly from disk. The 3D
performer switches to local Cycles poses on software renderers or slow frames.
The clock and lane renderer can run independently of the performer.

`PL.Logic.chart()` returns ordered `{beat,time,base,lane,status}` notes.
A perfect hit within 75 ms earns 100 points. A good hit within 180 ms earns
55. The multiplier rises after every ten hits up to ×4. A miss or a stray
tap breaks the streak. A full perfect run earns 44,400. Over HTTP the final
score is checked for rank before a top-20 name submission. Rehearsals and
local files skip both requests.

## Distinctness against every existing arcade game

| Existing game | Why Pulse Loom differs |
| --- | --- |
| Aurora Tower Defense | No tower placement or waves. Note timing drives the run. |
| Bastion Builder | No construction or siege defense. |
| Bayou Brawlers | No fighting or enemy health. |
| Core Crisis | No running, jumping or diving. |
| Crimson Descent | No lander flight or rescues. |
| Emberfall Gauntlet | No arena combat or style swaps. |
| Ironwake | No mech piloting or campaign missions. |
| Lumen Pinnacle | No pinball or flippers. |
| Midnight Menagerie | No creature management or collection loop. |
| Neon Brick Breaker | No paddle, ball, or destructible bricks. |
| Nova Striker | No shoot-em-up movement or projectiles. |
| Paradox Vault | No time-loop heist or echo planning. |
| Prism Warden | No exploration, combat, or sunlight puzzles. |
| Stormhook | No grappling physics or platform traversal. |
| Zephyr Circuit | No vehicle steering or racing line. |

The rhythm category is inspired by the timing clarity of Nintendo's Rhythm
Heaven and console note games. The rotating lane mapping, light-loom theme,
chart, music, and art are original.

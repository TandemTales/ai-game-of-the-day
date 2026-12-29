# Tidelock — module contract

## Concept

Pilot the Gannet from shore to shore, trailing cable through open water. The
loop secures every region that contains no storm. The boat can retrace its
line to reel in. Crossing an older segment or touching a storm breaks the
line and returns the boat to its last anchor. A 0.8-second grace period
protects a spare cable while the boat relaunches.

Claim 60% on each of five 90-second charts using three cables for the whole
voyage. Enclosing a gold buoy earns 250 points and an extra pulse up to a
maximum of three. A pulse freezes the storms for 2.5 seconds. They can still
cut the cable and the tide clock keeps running.

Hold an arrow, WASD or a direction on the pad to steer. A drag on the
chart sets a heading until release. A tap takes a single step toward the
pointer. Space or Freeze storms uses a pulse. Press P or Escape to pause.
Opening the guide at sea also pauses. Choose Resume when ready.

The chart log opens practice on any chart reached. Each attempt starts
fresh with one pulse and the normal seeded weather for that chart. It ends
after a single chart. Only voyages update the local best and cleared chart
count or offer an optional leaderboard entry. The module stays unlisted.

## Single-file ownership

Only the lead runs Git. Each polish assignment owns exactly one file; report
cross-file needs to the lead. A separate critic touches no implementation files.

| File | Owner / responsibility |
| --- | --- |
| index.html | lead: DOM, accessibility and script order |
| assets/js/logic.js | gameplay agent: deterministic simulation and capture |
| assets/js/render.js | renderer agent: chart materials, objects, lighting and VFX |
| assets/js/art.js, launch.js, harbour.js | Model loading, live rendering, film and Boatyard |
| assets/js/audio.js | audio agent: synthesized sound and audio lifecycle |
| assets/css/game.css | UI agent: responsive composition and control hierarchy |
| assets/js/game.js | lead: input, state machine, timing, DOM and leaderboard |
| SPEC.md, TESTING.md, PROGRESS.md | lead: contracts, evidence and handoff |
| ../__tests__/tidelock.test.js | lead: mechanics and solvability checks |
| ../tools/tidelock-browser-smoke.cjs | lead: browser and input proof |

The local scripts share window.TL. The chart, harbour and model inspector
combine Canvas 2D with Blender models. WebGL2 and the local Three.js module
are optional. Cycles film sheets support file URLs, software rendering and
the loss of a graphics context. All art and fonts are local. Offline play
skips the leaderboard. Sound uses Web Audio.

## Simulation and interfaces

33×25 cells, border initially claimed; cells are 0 water / 1 safe land.
Player uses integer cell coordinates; storms use floating coordinates rounded
for wall occupancy. Coordinate origin is top left. Logic.tick seconds are clamped
to 0.05. UI holds cardinal direction and moves every 0.085 seconds; releasing
stops. A cable is open until it reconnects. Capture flood-fills from ALL storms,
preserving every storm-containing region. Claimed cells never revert.

TL.Logic: W, H, charts, index(x,y), newGame(seed), move(state,dx,dy),
tick(state,dt), pulse(state), next(state), practice(stage,seed).
State includes cells, player, anchor, trail, enemies, buoys, score, lives, stage,
charges, rescued, ratio, time, freeze, invulnerable, clear, over, won, serial,
event, last, claim, fault and an optional practice flag. Fault records where
the line broke. The renderer uses serial to observe events without changing
the simulation.
TL.Render.draw(canvas,state,seconds); TL.Audio.unlock/play/toggle.
TL.Game.start/getState/getMode are integration and browser-inspection surfaces.

Scoring: 10 per newly claimed water cell including cable, 250 per buoy, plus
ceil(remaining seconds)×20 + chart number×500 on each 60% clear. Safe shoreline
movement earns nothing. Lives/score/charges carry between charts; clock resets.
Top-20 rank GET precedes name prompt and submit POST; offline errors stay local.

## Inventory and distinctness

Scanned every top-level game directory and the root catalog, including games
absent from that catalog. level-editor is a tool; comet-foundry is an abandoned
empty scaffold directory, not an implemented game. No directory was deleted.

| Existing game | Genre / why Tidelock differs |
| --- | --- |
| Aurora Tower Defense | tower placement / no towers or wave economy |
| Bastion Builder | defensive strategy / no draft or siege formation |
| Bayou Brawlers | side-scrolling brawler / no melee combat or scrolling stages |
| Core Crisis | arena survival shooter / no firing or core defense |
| Crimson Descent | action descent / no descending platform traversal |
| Emberfall Gauntlet | action combat / no room-clearing attacks |
| Gearwell | falling-block puzzle / no pieces, stacking or line clears |
| Ironwake | mech demolition campaign / no weapons, destructible buildings or vehicle |
| Lumen Pinnacle | pinball, unlisted / no flippers or ball physics |
| Midnight Menagerie | spooky arcade action / no enemy combat; territory topology is the objective |
| Neon Brick Breaker | paddle/ball / no bouncing projectile or brick clears |
| Nova Striker | shoot 'em up / no bullet patterns or aiming |
| Paradox Vault | time-loop stealth / no replay clones, switches or heist |
| Prism Warden | mirror-shield adventure / no reflection combat or exploration inventory |
| Pulse Loom | rhythm / no beat chart or timed note judgments |
| Stormhook | grapple platformer / no gravity, swinging or platform physics |
| Zephyr Circuit | kart racing / no lap, vehicle handling or competing racers |

## Selection research (2026-11-01 Pacific)

Searched SNES/N64 best sellers (Super Mario World, Super Mario 64, Mario Kart),
PS2/PS3/Xbox 360 leaders (GTA, Halo, racing/action), arcade popularity (Pac-Man,
Galaga, Qix), and indie/mobile territory mechanics (Paper.io and modern Qix
variants). This selection contributes to the classic-mechanic majority; it is
not an assertion that Qix was the best-selling game or that the catalog already
meets an exact 80/20 ratio. Rejected kart, shooter, falling-block and pinball
ideas because they duplicate implemented core loops.

Sources: [Museum of the Game popularity list](https://www.arcade-museum.com/top100),
[original Qix manual](https://www.aurcade.com/games/manuals/00000172.pdf),
[Paper.io publisher](https://voodoo.io/games/paper-io),
[SNES best sellers](https://en.wikipedia.org/wiki/List_of_best-selling_Super_Nintendo_Entertainment_System_video_games),
[N64 best sellers](https://en.wikipedia.org/wiki/List_of_best-selling_Nintendo_64_video_games),
[PS2 US sales research](https://www.gamesradar.com/games/as-the-ps2-turns-25-its-top-20-best-selling-us-games-are-revealed-gta-is-still-on-top-and-kingdom-hearts-beats-final-fantasy-10/),
[PS3 best sellers](https://en.wikipedia.org/wiki/List_of_best-selling_PlayStation_3_video_games),
[Xbox 360 best sellers](https://en.wikipedia.org/wiki/List_of_best-selling_Xbox_360_video_games).

## Original release plan (superseded by the November 2 hold)

Scaffold only tonight. Polish runs must use one-file workers and independent
harsh side-by-side critics with actual shipped-game screenshots. Visual,
gameplay, UI, audio and VFX are all unjudged. Early release requires every
critic passing and a separate shipping judge. November 14 forced release uses
the standing functional blocker gate and honestly records cosmetic debt.

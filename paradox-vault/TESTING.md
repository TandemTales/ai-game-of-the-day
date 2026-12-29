# Testing Paradox Vault (read before you touch anything)

Use these checks together.

1. `__tests__/paradox-vault.test.js` covers individual mechanics.
2. `__tests__/paradox-vault.design.test.js` checks room geometry and the minimum echo budget.
3. `__tests__/paradox-vault.campaign.test.js` loads the production state machine, drives all ten rooms and tests seven Lockdown cycles, pause, short dash taps, practice isolation and checkpoints.
4. `paradox-vault/tools/screenshot.js` captures six real Chromium viewports.
5. `paradox-vault/tools/smoke.js` plays the whole campaign in a browser with normal controls at an accelerated fixed clock.
6. `node tools/arcade-browser.cjs paradox-vault` tests the title exhibit, desktop and phone controls, overlays, saving, cancelling and submitting a score. It uses a local API stub and requires Playwright.

The simulation tests use a browser shim. Only the two browser scripts and screenshot sweep exercise actual DOM, canvas, module loading and layout.

---

## 1. Simulation tests

```
npm test                      # whole repo
npx jest paradox-vault        # this game only
```

`__tests__/paradox-vault.harness.js` loads `core.js`, `levels.js` and
`entities.js` as classic scripts inside a `vm` context under a minimal browser
shim (stub canvas/DOM/localStorage), so real gameplay code runs with no browser.
It exports:

```js
loadPV(opts)                  // -> {PV, sandbox, window}; a fresh isolated PV per call
makeWorld(PV, vault)          // mirrors game.js buildWorld()
driveActor(PV, world, a, inp) // step an actor through an array of inputs
reachable(vault, sx, sy)      // flood fill of walkable tiles
```

Covered today: echo-replay determinism, RNG stability, `Recording`
round-tripping and capacity, collision against sealed maps, per-vault level
integrity **including solvability** (every relic and the exit reachable from
spawn), and the SPEC §8 scoring formula.

**The solvability test earns its keep** — it is what found that vault 5's door
was placed on a `#` wall tile, which sealed the mask relic away and made the
vault impossible to clear. `solidAt()` checks terrain *before* door state, so a
door on a wall tile can never open. If you author a door, put it on floor.

Note `Recording` quantises inputs to 1/127. Tapes built from cardinal
directions (0, ±1) sit on that grid and replay exactly; arbitrary analog values
will not round-trip bit-for-bit, and the desync system exists to absorb that.

## 1b. Design invariants

```
npx jest paradox-vault.design
```

The solvability test in §1 flood-fills *terrain*, and door tiles sit on floor
terrain, so it proves "solvable if every door happens to be open" — not that the
doors can be opened at all. This suite closes that gap by modelling the devices
the way SPEC §8 rule 4 defines them:

* `plate` and `terminal` hold a signal only while an actor is standing there, so
  they **pin an actor down**. Needing N of them at once costs N echoes — the
  player is one actor, each echo is another, and somebody must stay free to
  carry the relic.
* `lever` and `receiver` **latch**. Once set they stay set and cost nothing.

A vault's echo cost is therefore the minimum number of simultaneously *held*
signals, searched over every configuration of the latching ones. That number is
asserted to fit the vault's own `echoes` budget.

Run it and it prints the campaign profile. Current state — every vault clears
with 2–5 echoes of slack:

| # | vault | echo cost | gated by |
|---|---|---|---|
| 1 | The Grand Foyer | 0 | nothing — tutorial, by design |
| 2 | Weighing Room | 1 | plate |
| 3 | Twin Locks | 2 | two plates at once |
| 4 | The Long Gallery | 0 | laser timing |
| 5 | Records Uplink | 2 | two terminals |
| 6 | Night Watch | 0 | sentry vision |
| 7 | Hall of Refraction | 0 | mirror → receiver latch |
| 8 | Portrait Gallery | 2 | plates + hazards |
| 9 | Deep Storage | 2 | plates + hazards |
| 10 | The Paradox Vault | 3 | three holds + hazards |

Note vaults 4, 6 and 7 cost **0 echoes** — they are gated by hazards or by a
latching receiver, not by holding a signal. That is deliberate variety, but it
means only 5 of 10 vaults truly require the signature mechanic, and the suite
asserts that ratio does not get worse. Topological reachability cannot see a
laser's timing or a sentry's cone, so "is this vault gated" is asked as
*held signals OR hazards*, never doors alone.

## 2. Screenshots / browser checks

Serve the repo root, then run the harness:

```
npx --yes http-server -p 8900 -c-1 --silent .
node paradox-vault/tools/screenshot.js out --vp 390x844
node paradox-vault/tools/screenshot.js out          # sweeps all six viewports
```

Viewports: `320x568`, `390x844`, `844x390`, `768x1024`, `1440x900`, `3840x2160`.
Mobile ones get touch + a phone UA so the touch controls appear.

Flags: `--url` (default boots `?vault=1&auto=1`; drop `auto` to land on the
title/brief screens), `--script file.js` (JS evaluated in the page before the
screenshot, for driving gameplay), `--wait ms`.

Writes `out/<viewport>.png` and `out/report.json` with fps, console
errors/warnings, non-local network requests and a horizontal-scroll check.

If playwright/Chromium are not local to the repo, point at them:

```
PV_PLAYWRIGHT=/opt/node22/lib/node_modules/playwright \
PV_CHROME=/opt/pw-browsers/chromium-1194/chrome-linux/chrome \
node paradox-vault/tools/screenshot.js out
```

**Actually open the PNGs.** A screenshot you did not look at verifies nothing.

### Query params (implemented in `game.js`)
* `?vault=N` — boot straight to vault N (**1-based**, so `?vault=6` is the
  `PV.Levels.get(5)` map, "Night Watch")
* `?vault=N&auto=1` — …and skip the mission brief

### Driving gameplay from a script

`PV.Input._down` is the raw button map:

```js
const D = PV.Input._down;
D.up = true;   // also: down, left, right, action, dash, rewind
```

Force the signature mechanic (spawns an echo):

```js
PV.Game.rewind();
```

State worth asserting on:

```js
PV.Game.state.phase   // 'boot'|'title'|'brief'|'playing'|'paused'|'clear'|'gameover'
PV.Game.world         // player, echoes, devices, relics, sentries, doors
PV.Loop.fps, PV.Loop.msAvg
PV.Particles.count
PV.Textures.bakeMs
PV.Render.camera      // {x,y,scale}
PV.Render.viewport()  // the rect the vault is framed into, after HUD insets
```

### Reading the fps number honestly

Keep resolution, browser flags, CPU load and device scale fixed when comparing
frame rates. The default renderer detects software WebGL and switches to local
animation strips in the vault. Compare with `?mesh=1` (force 3D actors when
available) or `?mesh=0` (skip 3D altogether). A `file://` game uses the strips
and static title portrait. Hardware frame rates require a separate GPU check.

## 3. Integration smoke test — run this before any release

```
npx --yes http-server -p 8900 -c-1 --silent .
PV_PLAYWRIGHT=/opt/node22/lib/node_modules/playwright \
PV_CHROME=/opt/pw-browsers/chromium-1194/chrome-linux/chrome \
node paradox-vault/tools/smoke.js
```

The smoke test confirms that a rewind spends one echo and spawns exactly one.
It drives the ten analog routes in [routes.cjs](tools/routes.cjs), checks for
alarms, desyncs and missing relics, clicks the transition buttons and ends the
run. It blocks the arcade analytics script and fails if practice contacts the
leaderboard. No account or score server is needed.

Use `--shots DIR` to capture the boards, `--vaults N` to shorten the test
or `--url` to change the location. Include `?vault=1&auto=1` with a custom URL.

## Non-negotiables

* Console clean — no errors, no warnings. The single
  `googletagmanager`/`ERR_TUNNEL_CONNECTION_FAILED` error is the arcade's
  analytics being blocked by a sandbox proxy, not a game defect.
* No horizontal scrollbar at any width:
  `document.documentElement.scrollWidth <= window.innerWidth`
* 60fps with 6 echoes + full VFX.
* Check that offline gameplay works from `file://`. The leaderboard requires HTTP(S).
* Never edit a file you do not own. See the owner table in `SPEC.md`.

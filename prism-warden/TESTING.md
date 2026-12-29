# Prism Warden â€” testing

Run all regressions: node node_modules/jest/bin/jest.js --runInBand

Channels diagnostic: `node prism-warden/tools/campaign-native.cjs touch --room=channels`
starts at a declared fresh B3 room-entry fixture and succeeds only after B3 is
cleared and the player exits. This is not a whole-campaign completion. Omit the
room argument for the ordinary full route. Use a unique PW_SHOTS directory.
Both modes record b3Trace: attempt/time, HP/hits, water/wading, mortar phases,
lob targets/impact countdowns, requested inputs, preceding native contacts,
planned waypoint and damage/death snapshots. Every retry gets a loss screenshot.
Damage causes are inferred from state/message; the diagnostic never instruments
or mutates gameplay damage handling. Preserve failures alongside passing routes.

September29 final:26 suites/474 tests pass. The two native-pilot cadence tests
fail under the old staging tolerances and pass with the corrections. Fresh full
normal-clock native touch wins all25 challenges,518.57 game/564.69 wall seconds,
4HP/38200score, with two retained retries (beacon and crown), no browser errors.
Evidence: node_modules/.cache/prism-warden/sep29-weekend-refined-native.
Earlier same-run Sluice timeout remains in sep29-weekend-channels-native; isolated
B3 before/after fixtures remain in sep29-channels-fixture-before/after. The full
route visits chapel/ferry, chooses four equipment mods and restores channels;
it does not visit every optional acquisition or demonstrate every tool strategy.
Six-size discovery/save/control sweep passes in sep29-weekend-sweep; all six
polarity captures and final touch ending inspected (4K downsampled). PW_SHOTS now
selects the discovery-smoke output directory as well. Neither route nor fixtures
establish human fun, physical devices, audio quality or AAA acceptance.

Run focused mechanics: node node_modules/jest/bin/jest.js prism-warden --runInBand
Browser harness will live at prism-warden/tools/smoke.cjs; serves local HTTP and
uses installed Playwright/Chromium. Evidence ignored under node_modules/.cache.
Required sizes:320x568,390x844,844x390,768x1024,1440x900,3840x2160.
Inspect each PNG; assert console clean, no horizontal overflow, independent
keyboard aim/move, native simultaneous touch, pause/retry, result and mock scores.

Mechanics acceptance: ray stops at solid cover; shield intercept/aim works;
receiver charge decays/latches exactly once; closed gate collision; projectile
front-facing reflection versus rear hit; guardian exposure/sword timing; dodge
cooldown and grace; rescue gated by guardian; deterministic legal-input victory;
idle cannot win, intentional route can; sanctuary optional and meaningful.
VM fixtures establish mechanics/reachability, not enjoyment. Native real-clock
routes must use actual browser input and disclose state-informed planning.
No production score should be submitted during verification. Full campaign,
physical-device quality and human enjoyment remain unverified until built/tested.

## September20 verified scaffold

16 focused mechanics regressions include a complete legal-input route, deterministic
replay, no passive shield victory, receiver/score anti-farming, collision, dodge,
sword/exposure, sanctuary healing and rescue. Full suite18suites/410tests PASS.
Run `node prism-warden/tools/solvability.cjs` for the explicit simulation pilot:
won15.5667 simulation seconds,4HP,3cracks,score2000,optional sanctuary. No state
injection beyond Begin; hidden state steers inputs. This is not human playtime.

`node prism-warden/tools/smoke.cjs`: six required sizes pass normal keyboard,
simultaneous native move+mirror/release,44px controls,pause/replay,mock rank+submit,
console/overflow and no external game requests. Optical, guardian and result
screens are declared fixtures; those do not prove a legal full run. Lead inspected
all six viewport captures, small-phone intro/results and actual reference comparison.
Initial favicon404, landscape HP wrap and overlapping guardian/keeper labels fixed.
4K captures downsampled by image viewer. Evidence:
`node_modules/.cache/prism-warden/sep20-smoke/report.json` and adjacent PNGs.

`node prism-warden/tools/native-play.cjs keyboard,touch` runs normal-clock actual
browser keyboard/mouse and native CDP touch with read-only state/camera planning.
Optional argument `recovery` deliberately takes a real hit, retreats to the
sanctuary, heals and finishes; `mirror-baseline` tests a passive guard strategy.
Windows defaults use installed Playwright under
C:/Users/jshun/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright
and Chromium under C:/Users/jshun/AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe.
Override PW_PLAYWRIGHT/PW_CHROME; set PW_SHOTS for output and PW_VIEWPORTS for smoke.
Local browser launch may require approved execution after sandbox spawn EPERM.

Independent critic initial desktop won21.70game seconds,hp2;native touch won33.28,
hp2. Mirror-only18scombat left guardian6/6,player3/6,no health-band score farming.
Actual recovery hp6->5->6 and then win48.07game seconds,hp5,score2050. Raw independent
report and captures are in ignored `node_modules/.cache/prism-warden/critic`.
A refined sidestep pilot is retained by the tracked native harness; later timings
may differ due input heuristic/browser scheduling. All are state-informed agents,
not human discovery, learning, enjoyment or physical touch hardware evidence.

Independent scene comparison used actual official Nintendo Link's Awakening image:
https://www.nintendo.com/en-gb/Games/Nintendo-Switch-games/The-Legend-of-Zelda-Link-s-Awakening-1514327.html
NON-BLIND OURS LOSES. No audio listening test, complete campaign, live leaderboard
submission, performance certification or AAA acceptance. Future expansion must
retain these negative findings and test the entire adventure before polish.

Lead tracked native reproduction: keyboard won35.40s,6HP,0hits,2100score. Initial
touch loss is preserved in native/play-report-keyboard,touch.json; pilot had a boundary heuristic that could pick a blocked escape direction. Clearance-aware sidestep plus
late dash changed only test inputs. Touch rerun won34.77s,5HP,1hit,2050score, no page
errors. Evidence in node_modules/.cache/prism-warden/native. Runtime unchanged.

Final shared pilot check: keyboard34.52s/4HP and subsequent touch32.78s/4HP both won.
The latter includes settled result UI capture plus computed visible/in-bounds replay
and score form checks. Earlier native screenshots were taken during incomplete
panel painting; the500ms settled capture is the reviewed final result. No runtime
change. Later success does not by itself prove the earlier pilot-loss cause.

## September21 route-foundation verification

`node node_modules/jest/bin/jest.js prism-warden --runInBand` passes17/17,
including the five-region/25-challenge manifest and connected-room graph
contract. The full repository
suite passes18suites/411tests. `node prism-warden/tools/smoke.cjs` first hit the
known Windows Chromium `spawn EPERM` sandbox restriction; the same command with
approved outside-sandbox execution passed all six required sizes, clean console,
no horizontal overflow, no external requests, keyboard movement, simultaneous
native touch move/mirror/release,44px controls, pause/replay and mock
rank-before-submit. The route manifest is loaded through the browser shell.

The current report and PNGs are ignored evidence under
`node_modules/.cache/prism-warden/sep20-smoke/`; lead inspected all six playing
captures plus representative ready, guardian and result captures. This proves
the route foundation and existing checkpoint remain browser-safe, not that the
five-region campaign is playable, enjoyable or AAA. The prior non-blind Link's
Awakening comparison still reads OURS LOSES; no independent critic or shipping
judge was available on this run.

## September22 evening: Verdant Aqueduct

`node prism-warden/tools/aqueduct-pilot.cjs [noferry] [noseal]` plays the whole
game (abbey via abbey-pilot, then continueRegion) through B1-B5 with legal
inputs only. The focused suite runs it (full + no-ferry, determinism). Smoke now
asserts the abbey beacon gives 'cleared', Continue enters spillway, captures all
six aqueduct rooms, then a declared fixture wins at the reservoir beacon.
Linux: PW_CHROME=/opt/pw-browsers/chromium (Playwright from /opt/node22). If a
six-size run flakes on timing, rerun one size per process (PW_VIEWPORTS).

## September23 Glass Kiln route checks

`node prism-warden/tools/kiln-pilot.cjs` first plays the legal-input Aqueduct route,
continues through the reservoir beacon, then exercises C1-C5 through `PW.step`.
The pilot uses hidden simulation state to select routes and react to encounters;
it proves a deterministic route is available, not human discovery or enjoyment.
The optional Quench Gallery is checked for manifest connectivity; this route pilot
does not claim its pickup has a distinct combat effect.

Focused regression also checks active cold bridge movement/water cancellation,
thermal determinism, solid collision, hazard grace, idle challenge completion and
the C1-C5 pilot result. Run `node node_modules/jest/bin/jest.js prism-warden-kiln
--runInBand` for this set and the full command at the top before every commit.
`node prism-warden/tools/audio-audit.cjs` uses browser `OfflineAudioContext` to
render opening and Weaver arrangements plus phase/glass/boss cues; it checks finite,
non-silent samples and output headroom, but it does not substitute for a human listen.
The Glass Kiln authoring is a chapter increment: Regions 4-5, full campaign ending,
and a gameplay effect for Glass Edge are still debt. The C5-only Weaver pattern and
the bundled local basalt/glass floor layer must stay deterministic and retain the
procedural floor fallback when `Image` is unavailable or the asset fails to load.

## September24 Glass Kiln combat and visual follow-up

Focused Prism Warden suite passes2 suites / 35 tests, including a Weaver pattern
regression (telegraph, five shard launches, unchanged ordinary sentinel behavior)
and a legal route. The full state-informed route from the Abbey through the
Aqueduct and Kiln reaches the kiln beacon at307.9 simulated seconds,3/7 HP, with
A1-C5 cleared and no retries. This does not establish human discovery or enjoyment.

The updated browser smoke passes 320x568,390x844,844x390,768x1024,1440x900 and
3840x2160. Each run checks keyboard/touch, pause/retry/replay, mock rank/submit,
console, external requests and horizontal overflow. Lead opened all six Region3
room screenshots at390x844, all six framed Weaver-thread screenshots across the
required sizes, plus the 1440x900 furnace and C5 captures and the downsampled4K
C5 capture. The room title is allowed to fade before those fixtures are captured.
The local generated WebP is requested same-origin only. Renderer VM checks pass for
both missing `Image` fallback and async asset load/static-cache rebuild.

The OfflineAudioContext audit again produced finite five-second renders at44.1kHz
with opening RMS .0568/peak .4216 and boss RMS .0936/peak .5594. Listening and
physical-device playback remain unverified. Latest gameplay and visual critic
verdicts are both OURS LOSES; see the latest dated PROGRESS entry for remaining debt.

## September24 final renderer verification

`node node_modules/jest/bin/jest.js prism-warden --runInBand`: 2 suites / 35 tests
pass. The final six-size `tools/smoke.cjs` pass loads
`assets/img/kiln-basalt-glass.webp` same-origin in every viewport and checks clean
console, no external requests or horizontal overflow, touch/keyboard, pause, retry,
replay and mock leaderboard. Current inspected captures and `report.json` are under
`node_modules/.cache/prism-warden/final-post-render/`. VM fallback checks cover both
missing `Image` and failed image loading. These checks do not establish human play.
The latest independent gameplay and visual critics still report OURS LOSES; see
PROGRESS for their reasoning, audio-listening limits and unfinished campaign scope.

## September25 Night Observatory

Full integrated repository suite:20 suites/438 tests PASS. Observatory adds9 tests
covering authored connectivity, charge/acquisition/held burst, finite reveal/fall
recovery, safe refill without farming, retry rollback, idle failure, linked twin
vulnerability, deterministic D1-D5 legal route and optional refuge consequences.
The old18-room assertion now checks25 authored rooms against the first4 manifest
regions; the Kiln route now expects cleared/next stars rather than final victory.

Run `node prism-warden/tools/observatory-pilot.cjs` for D1-D5 or add `--whole`
for the actual Abbey->Aqueduct->Kiln->Observatory chain. Latest outcomes: local D1-D5
57.33 simulated seconds,3/6HP; whole A1-D5 365.20 simulated seconds,4/7HP. Inputs
only through PW.step, no health/position/score injection, no retries; hidden state
steers the agent, so neither outcome establishes human duration or enjoyment.

The extended `tools/smoke.cjs` passes all6 required sizes, console/external-request/
overflow checks, keyboard and simultaneous native touch, retry/continue/replay,
mocked leaderboard and local-asset HTTP200 checks. Evidence is ignored under
node_modules/.cache/prism-warden/observatory-smoke. Lead viewed all6 sizes plus the
independent real reference comparison. For final path-hiding/label/four-action UI
changes run `node prism-warden/tools/observatory-visual.cjs`; output is under
observatory-final. All6 sizes and no-Image fallback pass; actual R/native touch
spends charge, all4 mobile actions have visible44px targets. Lead inspected final
captures;4K viewed downsampled2048x1152. Fixtures test layout, not lawful completion.

Independent normal-clock actual keyboard/touch D1 routes passed from a declared
stars-room entry (10.13/14.38 seconds,6HP, clean console). This does NOT constitute
whole-adventure normal-clock or physical-device play. Critic comparison is nonblind:
AAA FAIL / OURS LOSES, complete scope FAIL, fun not accepted. Final hidden-path and
beacon-label corrections received a scoped PASS. Audio listening, full human input
playthroughs, persistent saves and live leaderboard submission remain unverified.

## September25 Drowned Crown first pass

`node node_modules/jest/bin/jest.js prism-warden --runInBand` passes4 suites / 47
tests. `prism-warden-crown.test.js` checks the five-region reciprocal graph,
Observatory continuation into E1, the three phase gates and post-boss evacuation.
The phase test uses a returned-shot fixture, latches both circuits to isolate the
floor-transition condition, and advances the real cycle; the evacuation test uses
declared boss-defeat state, guides Ilex through the actual follow path, and reaches
the beacon through the opened gate. These fixtures do not establish a legal full
E1–E5 route.

`node prism-warden/tools/crown-visual.cjs` captures each authored Region5 room and
the boss forms/result panel at all six required sizes. Current run passes all six
with zero console errors, external requests or horizontal overflow; mobile
slash/dodge/prism/burst targets are each at least44px and onscreen. PNGs and
`report.json` are ignored under `node_modules/.cache/prism-warden/crown-visual/`.
Lead reviewed the room and boss sheets plus the phone, landscape, desktop and 4K
captures; declared boss/result states prove layout/rendering, not legal play. Full
Region5 route, normal-clock campaign, human play, physical touch, audio listening,
complete ending/save/equipment scope and AAA acceptance remain open.

## September26 full repository verification

`node node_modules/jest/bin/jest.js --runInBand` passes **21 suites / 443 tests**.
The Tidal Abbey legal-input pilot now reaches its beacon through the repaired
north stair; the chained Aqueduct and Kiln pilots also reach their beacons.
`node prism-warden/tools/crown-visual.cjs` passes all six listed viewport sizes,
with no console errors, external requests or horizontal overflow. It asserts
44px mobile action targets, the portrait message/touch-dock gap, landscape
message suppression and the result overlay, title, story and cleared combat
message. The browser harness transitions from `playing` to `won`, but seeds the
win flags. Visual phase/result states are fixtures and do not prove a full-play
Crown victory. The final captures were inspected at 320x568, 844x390, 1440x900
and 3840x2160; the short-portrait card's discoveries, restart action, score-name
field, submit action and leaderboard link fit above the touch dock, and the
compact-landscape boss label/bar clear the HUD.


## September26 weekend progression and whole-route verification

`node prism-warden/tools/crown-pilot.cjs --whole` reaches the ending through legal
PW.step inputs and public continuation APIs: all25 challenges, 437.52 simulated
seconds,2/7HP,37600score,zero retries. Independent critic reproduced the baseline.
`--whole --archive` also obtains the Keeper Archive and its alcove consequence:
447.32 seconds,1/7HP,37650score,zero retries. These times are simulated, not human
playtimes. No invulnerability, health, position, enemy or circuit injection occurs
in these routes. The always-east/slash `--naive` loss is only a no-autowin baseline.

Three public-beacon-selected runs cover every equipment choice:
`--whole --loadout=anchor` (444.07s,3/7HP),
`--whole --loadout=throwing` (437.52s,2/7HP), and
`--whole --loadout=alternate` (420.10s,1/7HP). Prior pilots release Mirror before
ordinary melee/optical rotation with Returning Blade. Thus these prove branch
completion, not active mastery of throwing or dual optical placement. Focused
`prism-warden-equipment.test.js` separately verifies behavior and tradeoffs,
projectile obstruction, phase clamps and independent prism placement.

`prism-warden-save.test.js` verifies pending/selected debrief saves, region rollback,
secured score/discoveries/equipment, won state, malformed active/stored rooms and
nonfatal denied/full storage. `tools/progression-smoke.cjs` uses declared completed-
beacon fixtures and actual browser choice/touch/keyboard interactions to verify all
four decisions, repeated reloads before/after selection, checkpoint rollback, blade
and two prisms, four acquired touch actions, and pause help at all six sizes.
Evidence: node_modules/.cache/prism-warden/sep26-progression/.

`tools/smoke.cjs` now selects equipment before continuation and expects the
Observatory to continue into the Crown, correcting its stale final-win assertion.
It checks keyboard/native touch, pause/retry/replay, mock leaderboard, local assets,
console/network and horizontal overflow. Evidence: sep26-weekend-smoke/.
Local Chromium needs approved execution after sandbox spawn EPERM.

Critic evidence: sep26-weekend-critic/review.md and current-side-by-side.png.
Comparison is NON-BLIND, uses a fresh official Nintendo page but a cached official
Link's Awakening image after fresh raw-image retrieval failed. Equipment/save
increment scoped PASS; AAA FAIL / OURS LOSES; complete scope FAIL; fun unproven.
No physical-device, full normal-clock campaign, audio-listening or live leaderboard
acceptance is claimed.

Final weekend full Jest result: **23 suites / 458 tests PASS**. Added legal E1–E5 route and Archive burst-crossing regression; final combined acquired-action six-size browser sweep PASS.


## September27 discovery and restoration verification

Final full suite:25 suites /472 tests PASS. New discoveries suite covers actual
polarity matching, Glass Edge aim/LOS/no-score behavior, moving-Hart optical
opening, quench/shade late effects, ten-effect inventory, exclusive restoration,
Crown-only recharge difference and D4 live-jam defense. Save regression verifies
selected restoration survives debrief reload and subsequent Crown rollback.

Run `node prism-warden/tools/discovery-smoke.cjs` for all six viewport fixtures:
F and native-touch polarity switch, all five acquired44px controls, HUD separation,
readable foundry/Seed Lens frames, two required debrief choices, save/reload,
permanent channel spans, ending narrative, console/network/overflow checks.
Evidence: `node_modules/.cache/prism-warden/sep27-discoveries/`. Lens/ending and
region entry are declared fixtures, not legal combat wins. Lead viewed all six
sizes, including 4K downsampled to2048; critic reviewed phone/landscape cues.

`node prism-warden/tools/crown-pilot.cjs --whole --loadout=alternate --restoration=channels`
wins423.60simsec/1HP/all25 with one upstream room retry. `--loadout=anchor
--restoration=beacons` wins447.57simsec/3HP/all25 with zero retries. These use public
choice/step/continue APIs and cover all eight equipment selections across two
runs. Independent no-choice baseline wins441.02simsec/2HP/zero retries. These are
state-informed simulations, not human duration, discovery or enjoyment evidence.

`node prism-warden/tools/campaign-native.cjs keyboard` or `touch` runs native
browser input under the normal clock. PW_SHOTS selects a unique evidence folder.
It reads state to plan but never injects game progress; up to two ordinary room
retries per room/six total are recorded. Initial sep27-native failures are retained.
The keyboard pilot dropped small steering components at a wall corner; diagonal
pulse modulation fixes that harness error. CDP touchEnd needs contacts to END,
not contacts to keep; the initial harness ended Move while retaining Mirror.
Corrected contact releases and28px pad travel were verified independently from
explicit room-entry fixtures. Final full-run outcomes belong in PROGRESS.md.

Fresh official Nintendo Link's Awakening screenshot downloaded and inspected in
`sep27-critic/side-by-side.png`; provenance and independent probes are in review.md.
Comparison is NON-BLIND: scoped mechanics/readability PASS, AAA FAIL / OURS LOSES.
Full optional-route, native-touch, physical-device, audio and fun acceptance remain
open unless a subsequent PROGRESS entry supplies that specific evidence.


Final native outcomes: corrected keyboard WON445.78game/447.72wall seconds,
all25,2HP,37850score,zero retries and actual four equipment/channel selections.
Corrected touch with ordinary retries lost A3 after four recorded retries;
402.14wall seconds, no console errors. That retry process predates the final
harness timestamp reset. See PROGRESS for retained failures and exact limitations.
Final optional-discovery UI excludes required rescues; all six ending fixtures
assert0/1 Crown discoveries when Archive is absent. No human/fun/AAA pass.

## September29 connected optional journeys and acquisition cues

`node prism-warden/tools/optional-pilot.cjs` plays a new campaign with all optional
acquisitions, actual public equipment/restoration choices and ordinary retries.
It reports every discovery, room, failure and outcome. Full independent simulation
wins all25 plus10/10 discoveries at480.2167 retained game seconds,2HP,39500score;
one Weaver death remains in the report. Executed time including that failed
attempt is502.5833 simulation seconds. These are hidden-state reachability checks.
`--room=stars --continue-fixture` explicitly starts a regional fixture and carries
its earned vessel/discoveries into the Crown; never label that a whole campaign.

`node prism-warden/tools/campaign-native.cjs touch --optional` uses the same
connected acquisitions under native controls and normal clock, with a separate
ranged Returning Blade opportunity planner. It records launched blades, correlated
HP changes, polarity state and prism count; these counters do not prove mastery.
`keyboard --optional --room=furnace --regional` and
`touch --optional --room=stars --regional` are labeled fresh regional fixtures.
Always set PW_SHOTS to a unique evidence directory. Failed attempts stay recorded.

Regional native results before the acquisition-cue fix: Kiln keyboard clears
C1-C5 plus valve/Glass Edge at119.77game/146.85wall seconds,5HP,6850score with one
Weaver death; Observatory touch clears D1-D5 plus sky chart/freed keeper at
121.58game/121.65wall seconds,5HP,7950score,zero retries. Both have zero browser
errors. They are separate initializations, not a combined full native campaign.

The fresh native chart image exposed a HUD bug: uncollected chart/archive rooms
immediately instructed departure, Quench advertised its locked return, and the
Vault hid its authored seal instruction. The objective now describes unfinished
acquisitions, narrows partial Quench/sanctuary tasks, and shows return directions
after completion. No exit, difficulty, pickup or progression rule changed.
Seven optional-route tests cover four old-code failures plus legal before/after
acquisition paths. `tools/discovery-smoke.cjs` now checks/captures all four optional
entry objectives at all six sizes, alongside existing controls/saves/results.
See PROGRESS for final full-suite, screenshot and whole-native outcomes.

Independent verdict: scoped route/cue checks only; whole-experience depth,
learning/replay/fun not accepted. NON-BLIND AAA FAIL / OURS LOSES against a fresh
Nintendo Link's Awakening screenshot. Next gameplay work should turn Quench into
an optional readable cut-versus-return encounter with recoverable mistakes;
reward totals and selected equipment alone cannot establish depth or mastery.

Final full suite27suites/481tests PASS. Fresh expanded discovery-smoke all6 sizes
PASS. Lead inspected six chart cues plus other optional cues, ending/loss and
reference comparison;4K viewed downsampled. Full optional native TOUCH wins
all25/10discoveries683.38game/717.92wallsec2HP39800score,one Shoal retry/errors0.
It loaded the pre-cue-fix runtime; cue-only changes have separate legal-route and
browser regression evidence.24 observed blade launches and24 correlated HP drops
are not mastery proof; no useful two-prism circuit or polarity switch observed.
Exact traces/screenshots: sep29-optional-touch; regional native fixtures:
sep29-optional-stars-touch and sep29-optional-kiln-keyboard; fresh UI fixtures:
sep29-optional-cues; independent review/comparison: sep29-optional-critic.

## September30 Quench encounter, floor art, and responsive review

The complete repository suite passes at the final Quench implementation:
`node node_modules/jest/bin/jest.js --runInBand` — 27 suites / 483 tests.
The focused optional-route suite passes 9/9, including covered entry, safe
Glass Edge pickup, northern retreat, shot cutting, a recoverable hit, a returned
shot jam, and valve shutdown. JavaScript syntax checks and `git diff --check`
also pass.

`PW_SHOTS=node_modules/.cache/prism-warden/sep30-quench-final8`
`node prism-warden/tools/discovery-smoke.cjs` passes at 320x568, 390x844,
844x390, 768x1024, 1440x900, and 3840x2160. Each report has no browser errors,
external requests, or horizontal overflow; the Quench touch hint and objective
are checked at each size. The first Chromium launch returned Windows `spawn
EPERM`; the scoped elevated retry completed successfully. I opened and inspected
all six `*-optional-quench.png` captures; the 4K image was viewed downsampled.
Evidence and report: `node_modules/.cache/prism-warden/sep30-quench-final8/`.

An independently authored native gameplay trace found: spawn and pickup remain
safe through 3.5 seconds; crossing an exposed upper volley took one hit (6 to 5
HP); retreat behind cover caused no further damage; an exposed lower-sniper lane
caused a hit; Glass Edge cut a nearby round; Mirror returned a round and jammed
the upper turret; the valve silenced both turrets and removed live hostile shots.
Both exits worked. These mechanics and lane checks are fixture/step evidence,
not human play, mobile-device usability, or fun evidence.

The final visual side-by-side verdict remains **AAA FAIL / OURS LOSES** against
Nintendo's official *Link's Awakening* reference. The local floor art adds strong
amber/cyan material identity, but its cracks compete with combat tells, the
320px objective is small, player/attack hierarchy and depth staging trail the
reference, and the coaching plate obscures lower threat geometry. Critic
evidence: `node_modules/.cache/prism-warden/sep30-quench-visual-critic-final8/`.
Physical-device checks, audio listening, novice learning, fun, and shipping
acceptance remain open. No `.aaa-complete` or release claim.

## December 29 art and controls pass

The older reviews above cover the previous renderer. For the current cast, proofs and build commands see [the Blender notes](../docs/art/README.md#prism-warden). Serve the project root over HTTP. `?mesh=1` forces the live actors, `?mesh=0` uses their Cycles renders and `?classic=1` checks the original battle sprites. Opening the HTML via the filesystem also exercises the pre-rendered path. Local scores can still be viewed after an unsuccessful network request.

From the repository root, with Jest, Chromium and Playwright available, use distinct `PW_SHOTS` directories for the browser scripts. Set `PW_PLAYWRIGHT=playwright` and `PW_CHROME` to a local executable as needed. Set `ARCADE_BROWSER` for the shared browser checks.

```sh
node node_modules/jest/bin/jest.js --runInBand prism-warden
node tools/arcade-browser.cjs prism-warden
node prism-warden/tools/smoke.cjs
node prism-warden/tools/discovery-smoke.cjs
node prism-warden/tools/progression-smoke.cjs
node prism-warden/tools/campaign-native.cjs touch
node prism-warden/tools/campaign-native.cjs keyboard --optional
node prism-warden/tools/campaign-native.cjs touch --optional
```

- 105 focused tests pass. The new cases include prism placement and guard thresholds, permanent crossings, the valve unlock, retry hints, near misses on the first two receivers, and the opening pilot at 16 different input cadences. The small angular tolerance applies to the first two seals with touch or arrow aiming, while intercepting an unobstructed beam. Mouse aim remains exact.
- The shared browser check exercises simultaneous touch, the two mouse buttons, keyboard, aim assist, zoom, pause, frozen drawing, the guide and a late rank response across a retry. All rank and submission calls are intercepted locally.
- Smoke, discovery and equipment checks passed at 320×568, 390×844, 844×390, 768×1024, 1440×900 and 3840×2160. The main sweep reported zero browser errors and zero external requests. A separate late-asset check verified the permanent room cache after slow WebP loads. At 4K only the drawing surface reduces resolution under sustained pressure. The DOM text and input geometry stay at display resolution.
- The normal-clock touch route cleared all 25 challenges with a retry in the Abbey Beacon, 37,900 points and 2 HP. The optional keyboard route cleared all 25 without a retry, with 39,750 points and 1 HP. A separate optional touch run visited all 31 rooms, earned all ten logbook entries plus the Ferry Heart, and won with 40,500 points and 7 HP after a retry at the Crown. These runs used the earlier Cloister pilot. Its 87-second opening on the optional touch run exposed a steering problem near the emitter. With the revised pilot and touch tolerance the next opening took 23 seconds.
- The pilots read game state and send inputs through the browser. Their scores demonstrate reachability and differ with timing. They cannot assess an unfamiliar player's experience. Hardware GPU performance, physical phone ergonomics and public leaderboard writes remain unverified. Chromium here uses SwiftShader. Its forced live 3D path is slow, so the default battle path on software graphics uses the rendered poses. Test `?mesh=1` on hardware before drawing performance conclusions.

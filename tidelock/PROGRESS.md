# Tidelock progress

## 2026-11-01 Pacific — scaffold intent

STOP absent. Synced dev after a successful authorized retry of sandbox DNS.
Gearwell is complete; no active game remained. Select and record Tidelock before
runtime code. Tonight: deterministic territory-capture logic, procedural chart,
keyboard/touch controls, score/retry/leaderboard, tests and direct browser proof.
No polish-night critic or early-release claim. Main stays untouched.

First next-run priority: inspect the verified slice, then improve two bounded
disciplines with separate independent critics under SPEC ownership rules.

## Playable scaffold and browser verification (completed 2026-11-02 Pacific)

- Pushed selection/intent c5d8d9c, then playable slice 84ea467. All runtime work
  uses window.TL classic scripts; no runtime asset/font fetches. The root catalog
  now features Tidelock with its own procedural SVG, rating block and leaderboard
  links. Gearwell remains the first older card; existing game entries are retained.
- logic.js owns seeded storms, vulnerable cable/retraction/self-crossing,
  multi-source flood fill, buoy rescue/charge accounting, pulse, three lives,
  score, clock, five-chart advance and victory/loss. render.js draws the chart,
  cable, buoys and storms. audio.js supplies procedural event tones. game.js
  connects real input, resize, pause/visibility, HUD/retry and rank-first scores.
  index.html and game.css provide the responsive shell; SPEC and TESTING define
  one-file ownership and verification. Tests and browser tool are necessary
  evidence for the new rules and end-to-end input/state/leaderboard flow.
- Baseline full Jest: 29 suites / 497 tests PASS, 262.726 seconds. New focused
  suite: 10/10 PASS, including all-five-chart capture topology and long-run storm
  wall occupancy. Post-scaffold full Jest: 30/30 suites, 507/507 tests PASS,
  exit 0, 271.949 seconds. Report: node_modules/.cache/tidelock-full.json.
- Approved local-HTTP Edge harness PASS all six exact sizes: 320×568, 390×844,
  844×390, 768×1024, 1440×900, 3840×2160. No horizontal overflow, app warnings,
  page errors or external game requests; all deck controls >=44px. Verified
  real keyboard steering/release, native touch direction/pulse, pause/resume,
  live-input capture (3490 points, 41% safe, two rescued buoys), score carry,
  replay and file:// boot. Separate parked-storm fixture reached clear and
  next chart; shortened-clock fixture reached loss. LOCAL mock observed rank
  GET then submit POST (8030 points); production APIs were never contacted.
- Opened all 12 title/play PNGs and input-capture, chart-clear, gameover and
  resized phone PNGs. Ignored evidence: node_modules/.cache/tidelock/browser-smoke.
  Native 4K captures are viewer-downsampled. Initial sandbox Edge launch failed;
  authorized retry passed. Playwright installed only in ignored QA scratch.
- Visual/readability and functional scaffold checks PASS; all AAA discipline
  critics remain UNJUDGED. Scaffold night does not run polish/critic loops or a
  shipping judge. No .aaa-complete, release or main promotion. Debt: sparse
  flat chart materials, limited object/VFX hierarchy, synthetic event-only audio,
  repeated chart geometry, cramped 320px secondary copy, desktop/4K whitespace,
  untouched physical-device balance, human first-play/fun and hardware performance.
- Next run: read this handoff, preserve capture/input/leaderboard proof, then
  assign render.js and game.css to separate one-file workers with independent
  harsh shipped-game screenshot critics. Authored chart variation and dedicated
  audio/VFX review remain later work. Forced release remains November 14.
- Unrelated artifacts/gearwell-ad files appeared during this run; preserved
  and excluded from every Tidelock commit.

## Final handoff — 2026-11-02 08:08 Pacific

Catalog/browser unit pushed as 5778d9e. Final extended browser run PASS also
checks DPR2 phone backing resolution, actual Featured Game image loading,
featured rating data-id and links, 14 catalog cards and exactly one retained
Gearwell card. Opened both new PNGs. Source SHA256 manifest is saved beside
the screenshots. Full-suite PASS above covers all final runtime source; final
changes after it are browser QA and documentation only. JS syntax and diff
checks PASS. All Tidelock work is pushed to dev; main/origin/main remains
69400b9. Selection began November 1 Pacific and the run finished November 2.
Next first work and unjudged quality debt remain as recorded above.

## 2026-11-02 — user feedback overrides previous next-run instructions

The user considers Tidelock too simplistic and requests more ambitious games
with three ideas presented for explicit user selection before starting. Tidelock
is on hold, not complete; its November 14 target and further polish/release are
suspended. Preserve its files and existing catalog until a selection authorizes
the next implementation. Read .arcade-agent/game-proposals.md and the updated
runner's awaiting-user-choice gate. Do not follow the prior polish-next advice
while selection is pending. No replacement runtime has been started.

## December 29, 2026 · Arcade art pass

The arcade-wide pass includes this module. Its existing unlisted routes
and the public catalog policy remain unchanged. The five charts now have
separate seas, buoy fields and starting weather. The painted harbour,
Boatyard and overhead chart share the animated Gannet and bell buoy from
[the Blender workshop](../docs/art/README.md#tidelock). Chart practice and
the animated guide are available at the harbour.

Fixed fractional movement, phantom captures while reeling in, an instant
clear during damage protection, pulse expiry inside a tick, the position
of the cable break, stale hints on resume and the display of point totals.
A top-20 result requires an explicit score submission. Practice and local
file play skip it.

- All 22 mechanics tests passed. Live seeded crossings at three simulation
  steps cover the entire campaign. The two rigs passed 5,151 transform
  samples and the 76-view projection comparison had 99.02% minimum
  silhouette overlap with the Blender renders.
- The six-size browser smoke, desktop and phone arcade checks and direct
  file boot passed. The layout sweep exercised 590 combinations across
  five states, supplemented by dialog, gesture and focus tests.
- Real-time keyboard and emulated touch pilots cleared the five charts
  with all three cables intact. Each saved 15 buoys. Their respective
  totals were 41,480 and 41,460. Both retained the chart log on reload.
- Additional local checks covered a context loss at sea, late
  rank response after a replay, offline and malformed ranks, invalid name
  and malformed confirmation. All leaderboard traffic was mocked.
- Headless Chromium supplied the browser evidence. Physical devices,
  first-time players and a hardware GPU were outside this check.

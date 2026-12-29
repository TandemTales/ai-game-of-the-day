# Tidelock verification

Run from the repository root. The browser scripts use local Playwright,
installed Edge or the browser named by `ARCADE_BROWSER`. Set `NODE_PATH` if
Playwright lives in a separate scratch installation.

```sh
npx --no-install jest --runInBand __tests__/tidelock.test.js
node tools/arcade-browser.cjs tidelock
node tools/tidelock-browser-smoke.cjs
node tools/tidelock-browser-smoke.cjs --voyage
node tools/tidelock-browser-smoke.cjs --models
node tools/blender/check-rigs.mjs tidelock
```

## Mechanics and campaign

The mechanics tests include parked-storm fixtures for topology and exact
point totals. Separate tests steer through all five charts at three tick
intervals with live seeded storms, ordinary pulse rules and no damage.
The practice, partial pulse, broken cable, protection, reverse and
fractional-input cases check specific failure paths.

The default browser smoke uses six viewports from 320 × 568 to 3840 × 2160.
It checks keyboard and touch, 44-pixel controls, layout, release, pause,
live capture, replay, a 2× backing surface and local file boot. It uses
fixtures for a separate chart transition and timeout. Scores stay local
throughout. The mock verifies a rank check before the player opts into
submitting. The routing check follows the existing unlisted status.

`--voyage` drives real-time keyboard and CDP touch events on separate runs.
Add `--keys` or `--touch` to isolate one. The pilot reads the state to time
inputs. It never moves a storm or edits the simulation clock. Keep the
machine uncrowded since the pilot needs to release within one 85 ms step.
After the last landing, the test checks the rank request, chart log,
reload and launch of the final practice chart. Look in
`node_modules/.cache/tidelock/browser-smoke` for local evidence.
## Rendering

Use `?actor=mesh` over HTTP with WebGL2 enabled to force live skinning.
Use `?actor=film` to inspect the corresponding Cycles frames. Direct file
play, software graphics and lost contexts use the film path automatically.
Open Boatyard. Try both models, a drag, the turn buttons, the arrow keys,
Home, Space and the motion toggle. Test the guide from the title and again
from a paused chart. The latter must leave the clock paused when closed.

`--models` needs WebGL2. It isolates the art module, stops the outer game
loop and compares the first animated pose, deck projection and 36 azimuths
for each rig against the exported Cycles images. It flags clipped views,
silhouette overlap at or below 97% and mean absolute channel error of 32
or more on opaque common pixels. These comparisons measure how well the
runtime matches the Blender renders. The reference drawings and the
editable scenes are in [the art notes](../docs/art/README.md#tidelock).

The rig checker needs Three r185. It measures animation transforms against
the exported timeline. Browser checks use desktop Chromium and an emulated
touch screen. Physical device performance and first-time player impressions
require separate tests.

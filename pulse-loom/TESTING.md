# Pulse Loom testing

From the repository root, with Jest installed and Playwright available to Node,
run the following commands. Set `ARCADE_BROWSER` to a Chromium executable if
Playwright's bundled one is unavailable.

```sh
npx jest --runInBand __tests__/pulse-loom.test.js
node tools/arcade-browser.cjs pulse-loom
```

The browser check starts a local server and stubs score requests. It covers
rehearsal, full performance, keyboard and touch targeting, pause, count-in and
restart. On desktop it also parses the shipped GLB, binds eight fingertips and
one ankle on the first pose, and compares the positions on all 96 frames to the
markers exported by Blender. The tolerance is 0.02 in a 1080-unit camera span.

## Additional checks

- Visit `/pulse-loom/index.html` over HTTP. Drag the character or press the arrow
  keys on the turn control. Home restores the front pose. Try `?actor=mesh`
  to exercise WebGL on a software GPU and `?actor=film` for the image sheets.
  On disk, verify the film path and no rank requests. Use the
  [model build instructions](../docs/art/README.md#pulse-loom) after editing the rig.
- Check title, guide, rehearsal picker, song, intermission and results from
  320×568 to 3840×2160, including short landscape. Inspect the first and last
  notes, the three movement changes, the near and far ends of every lane,
  long combo counts, reduced motion and blocked sound. Changing timing
  applies to the next start.
- Pause while notes approach, resume and confirm the three counts leave the
  chart frozen. Repeat after muting, losing focus and returning. Play each
  movement alone and confirm the lead-in and absence of rank requests.
- Against a local leaderboard stub, check rank GET before a top-20 POST, an
  invalid name, a network failure, a retry, and an old rank response arriving
  after a replay starts. Live leaderboards should never receive test scores.

The art pass included two scripted real-time Chromium playthroughs with native
input. Keyboard reached 126 perfect hits for 44,400 points with two pauses.
Offline touch hit 125 perfect and one good for 44,355. A controlled-clock run
checked six screens at 21 sizes, including silent playback. These checks cover
browser timing and layout. Perceived latency on physical speakers or Bluetooth
headphones still needs player judgment.

# Rattletrap Express | What changed and why

## A run worth repeating

Hold **Roll** (Shift) down the first hill. Smash the station door, let the ramp launch Pip and tap **Jump** (Space) when the button turns gold. Follow the high tickets, coast back into the crate and bounce off the drum. The green strip near the caboose is the jump for Teddy. If the airborne jump feels rushed, pause and select 75% or 50%. If you miss the tickets, keep going. The toy and all 1,000 points are still available.

For a very different ride, try 05 after the first reunion. Kick off the wall, grab the winged ticket on the way down and dive back through the crate to save the chain. In 18 the higher route changes where you land on the sliding roof. Steer right and watch the light on the roof. Try 20 with a full strip and feel how much sooner you have to commit to the first reversal.

## Design decisions

The starting build was the active 20-stage campaign at `9c81d85`. The project subsequently advanced to `687c666`. Both sets of changes are in this local version. On the initial measured route all 20 stages were solvable for full points in about 111 seconds of simulation. The opening took one action after starting the roll. After a perfect clear there was little reason to tackle it differently.

| What I wanted to improve | What I changed | How to tell |
| --- | --- | --- |
| Make the opening a decision | Put the first winged ticket directly on the ramp launch. Catch it for one midair jump. Use that jump to follow the high line or stay on the lower arc. | Both routes can rescue Teddy and chain the wall, crate and drum. Holding Jump through the catch cannot spend the new jump. |
| Give each region a reason to revisit | Designed three-ticket paths in every stage. Four stamps earn the region’s enamel pin. All 20 earn Golden Pip. The passenger book can take you straight to a missing stamp. | The four early takeoffs are marked in gold. Some later flights require a controlled dive back to the ground. Individual stamps persist across replays. |
| Make failure understandable | Reworked cues around the moving sack, bucket, wax drums, beetles, freight hooks and roof. Made the buffer work near a catch and kept the bucket’s takeoff property through edge grace. | Buttons light on the actual action. Green signals the main route and gold signals an optional jump. A dashed Roll button means release. |
| Let players set the pace | Added speed selection on Pause and Stages. Slowing the game changes how frequently the fixed steps run. | At 50%, 105 video frames at 60 Hz produce 105 simulation ticks. At 75%, 20 produce 30. Pause contributes zero. Moving platforms and the replay follow the same clock. |
| Give a finished stage a second goal | Added optional personal ghosts, checkpoint comparisons and best-time feedback. A retry shows a completion message and preserves the clean record. | Turn on **Race my best** in Stages. The ghost appears as soon as paths separate. Times use simulation time at any speed. |
| Keep momentum across a region | Added **Nonstop ride**. A short score message replaces the first three result cards, holding Roll carries through, and the fourth stage stops at the reunion. | A run can continue directly from 01 to 02. Finishing 04 still gives the wall-kick unlock and a passenger-book page. |
| Make the route easy to read at speed | Rebuilt the stage art, placed the visible landing surfaces on their collision lines, enlarged Pip in wide views and kept the camera steady during high jumps. | Watch Pip above the boiler hatch, at honey-wall contact and on a moving hook. Dust and sparks follow the current support. Reduced motion suppresses extra bursts and drift. |
| Make success visible and audible | Tied rising chimes and glints to ticket catches, a curved wake to the extra jump, a stamp to completing the set and a pin to a finished region. | Miss a ticket and compare. The stamp and pin require the actual collection. The score still uses the original rules. |

### Sources and their limits

- Ryan, Rigby and Przybylski found associations between enjoyment, autonomy and perceived competence in their studies of games. That suggested an optional mastery line and a personal comparison the player can switch on. [The Motivational Pull of Video Games](https://selfdeterminationtheory.org/wp-content/uploads/2020/10/2006_RyanRigbyPrzybylski_MandE.pdf)
- Maddy Thorson describes the benefits of forgiving near-edge jumps and early inputs. I used that approach when a moving platform left the rider’s feet between a cue and a press. The existing 95 ms grace period and 130 ms buffer stay in the solver. [Celeste & Forgiveness](https://www.mattmakesgames.com/articles/celeste_and_forgiveness/index.html)
- Nintendo’s developers describe ways for different players to choose how much challenge they take on. Here, optional high flights share the same level with the ordinary route and leave the rescue score intact. [Ask the Developer, Vol. 11, Part 3](https://www.nintendo.com/en-ca/whatsnew/ask-the-developer-vol-11-super-mario-bros-wonder-part-3/)
- The accessibility guidance on adjustable speed motivated the two slower settings. [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/include-an-option-to-adjust-the-game-speed/)
- Kao and colleagues found that feedback contingent on success supported several motives, while stronger amplification had downsides in their action RPG experiment. I reserved large flourishes for specific events, with no camera shake or forced freeze. The experiment offers a design hypothesis for this platformer. [How Does Juicy Game Feedback Motivate?](https://people.csail.mit.edu/dkao/pdf/3613904.3642656.pdf)

## Playtest findings

The first test used rehearsed movement to check that each level could be solved. A second player script reacted to the same text under the game window. Its early results showed how passing the first test could hide bad advice. In 02 releasing immediately at the original cue left Pip short of the moving sack. Now the cue follows the sack. In 08 a jump within the edge grace lost the identity of the bucket and failed to break the skylight. In 10 and 11 the deck could be too short to wait until landing before asking for the next jump.

| Ordinary route, starting immediately | Earlier full scores | Revised full scores |
| --- | ---: | ---: |
| Act at the cue | 18 / 20 | 20 / 20 |
| Wait 200 ms | 17 / 20 | 20 / 20 |
| Wait 250 ms | 16 / 20 | 20 / 20 |

At 250 ms the earlier failures were 02, 08, 10 and 11. With 16 different start offsets, an intermediate build still had seven failures in 320 attempts at this delay. That led to a more central lever in 04, earlier green strips and a better pickup position on 11, and a landing cue while still in the buffer window on a receding hook in 13.

On the aerial route I moved the 13 and 15 tickets after measuring the effect of moving hooks and drums. The first 19 retune made even a deliberate detour collect Cinder. I restored the toy’s original position. In 18 the front of the roof needed an earlier signal after a long flight. At a fixed 200 ms response those changes took the full-score-and-stamp count from 275 to 312 of 320. At 50 ms only 53 of 320 did both. At 250 ms the corresponding result was 101 of 320, with 301 finishes.

The trouble was mostly vertical. Tapping immediately while still rising could leave Pip below the last ticket. A late tap could overshoot the next deck. For a fresh wing tap I now estimate the flight time to the last ticket from the distance ahead and the current horizontal speed, with a floor of 410 world units per second. I use the game’s fixed-step gravity to find a range of lifts through the lower part of the pickup. If the normal lift falls inside it, the lift stays unchanged. The boost is bounded and respects camera headroom. There is no horizontal correction. A player can still brake out of the arc, skip it or take a dive.

Small changes to eight ticket paths, extra room for the trailing edge of the wing and a release instruction for a held Jump made the full strip more forgiving. In 19 the first two tickets float with the first vent and use identical coordinates for drawing and collision. The train extends 20 units farther toward the second vent after a successful early bounce fell short during a wider sweep. In 13 the cue for the last hook can appear while descending toward the green strip. The second fall at normal speed now points out the slower practice settings. The first and third falls give a recovery hint.

Seven aerial runs with a fixed 250 ms response still stamped 19 but missed Cinder. I tried moving the three tickets closer to the best arc. That also gave stamps to 19 ordinary runs. I kept the two flight paths separate and instead looked at how the second vent moved underneath the toy. At 128 points through the vents’ shared cycle, the static rescue missed 100 of 4,096 aerial passes. Cinder now rides the second jet. The toy center moved 10 units right and 7 down and floats by 1.25 times the piston’s vertical travel. Both the picture and the pickup use that position. The 44-unit radius stayed the same. The low route still passes underneath if you uncurl after the second vent.

One of the next 4,096 high flights caught the first and third tickets but passed just below the second. Adding 24 more varied responses at each phase found nine more such flights. The closest approach in the worst case was 50.41 units from a 49-unit catch. Moving the middle ticket four units right and two down brought that case inside the catch. I also removed the three-unit decorative bob from the strip on this stage so the jets supply all of its motion.

| Final input sweep | Attempts | Result |
| --- | ---: | --- |
| Ordinary, eight fixed delays from 0 to 250 ms, 16 starting offsets | 2,560 | All finished with 1,000 points, zero stamps |
| Aerial, eight fixed delays from 0 to 250 ms, 16 offsets | 2,560 | All finished with a stamp and 1,000 points |
| Ordinary, independently varied 100–250 ms delays, 32 offsets | 640 | All finished with 1,000 points, zero stamps |
| Aerial, independently varied 100–250 ms delays, 32 offsets | 640 | All finished with a stamp and 1,000 points |
| Each route, independently varied 133–200 ms delays, 32 offsets | 640 each | Full scores on both routes, all stamps on the aerial route |
| Ordinary, fixed 300 ms, 16 offsets | 320 | 277 finishes and 229 full scores |
| Aerial, fixed 300 ms, 16 offsets | 320 | 256 finishes, 57 full scores with stamps |
| Stage 19 alone, 128 vent phases and 56 response patterns on each route | 14,336 | All finished with 1,000 points. All 7,168 stamps came from aerial runs. |

The experiments use the game’s 120 Hz step and count the first attempt only. The campaign tests change starting offsets in increments of 23 ticks. The dedicated boiler test samples one shared cycle of both pistons, with a run for each delay from 0 to 30 ticks and 25 runs that vary the delay within the stage. The response script knows how to operate the controls. It cannot measure the time a new player takes to understand a sign. The fixed and varied delay tests are separate from the keyboard and touch tours.

### Playing from the screen

I also chose keyboard inputs by looking at screenshots of the game. I knew the courses and stopped the browser clock between decisions. I played 01–05 at 976 × 644, replayed those inputs to continue through 12 at 938 × 606, then did the same to finish 13–20. The [recorded key presses](INPUTS.txt) took 13,604 simulation ticks, or 113.37 seconds of movement. Each course finished on the first attempt with all three tickets, the toy, the chain and no falls. This is a check of the on-screen clues and the feel of the routes at chosen moments. The live-clock tests below measure timing separately.

In the opener I pressed Space just as Pip’s nose reached the wing, before the count visibly changed. The buffered jump took the high line. On the baggage cars I judged the jump from the green plate before seeing the button change. The last jump gave me enough time to see the STOP sign and let go of Shift beside the sack. In the hayloft I released Shift after jumping, then pressed it again just short of the center of the red arrows. I used the same move on the drums. A more interesting use came in 05, where the ticket flight took me above the crate and a dive saved the chain.

In 13 I had to read both the hook and the strip traveling with it. In 14 I released Shift high in the air, watched Pip’s nose drop as the third ticket came in and pressed Shift again to dive under the fans. In 18 I held Right together with Roll from the loose roof to the exit jump. In 19 I picked the hatch from its painted top, dove through and used the wing above the piston.

The last reversal was my favorite. The extra lift in 20 bought me three tickets and left less room to turn. I held Left on approach to the second jump, then switched straight to Right for the last brake. I would replay that and the dive back through the crate in 05. Both made me think about where I would need to land while deciding whether to go for the ticket.

I checked whether taking the tickets always slows you down. These are full-score finishes with no idle time before moving. The first two columns use the cue follower with a delay of 20 ticks per action (one sixth of a second). The final column uses the recorded keyboard choices. The comparison is in simulation ticks at 120 Hz.

| Stage | Ordinary | Tickets | Tickets played from the screen |
| --- | ---: | ---: | ---: |
| 01 Catch the caboose | 725 | 725 | 720 |
| 02 Special delivery | 784 | 779 | 765 |
| 05 Washout wall | 991 | 995 | 970 |
| 10 Wax drum run | 505 | 531 | 531 |
| 20 Brake the engine | 914 | 990 | 882 |

In 05 the automated flight arrived at the checkpoint 40 ticks behind, but finished just four ticks behind. In 20 the ticket route cost 76 ticks, or 0.63 seconds, on those commands. With a different turn and jump, the recorded high route beat both. That makes the checkpoint comparison and the personal ghost useful even after a full-score clear. These are examples of possible runs. None is an established fastest time.

The remaining risk is how quickly someone new can learn to alternate between holding and tapping Roll while watching both Pip and the next landing. The guide, pause reminder and two slower settings give that player ways to practice.

The screen pass caught a result title referring to a bridge after the hayloft, a cropped footer on shorter windows, disconnected foam at the pier and a sign behind the rider. The new title matches the hayloft. Reducing the height of the game window in the compact layout brought the footer inside the viewport. In a sweep of 364 landscape sizes over 600 pixels high, 104 had a footer extending past the bottom before the change and zero did afterward. Smaller landscape phones dedicate the visible screen to play and keep the other controls below it.

### What the input tests found

- A held Roll initially stopped working after Pause. A second finger on Pause also missed the native click while the first finger was on Roll. Both controls now work together. Releasing during Pause or leaving the window cancels the hold. Pending taps do not fire on return.
- The mail sack at the end of 02 requires braking. Pressing Roll during “Next up” after this stop was ignored. The game now remembers that hold and ignores steering and Jump until the next stage. The Nonstop tour tests all 15 handoffs and the five reunion stops. It also checks that pressing Space between stages cannot open the map.
- A menu button retained keyboard focus after a click. On foot, pressing Space could toggle sound, open the map or restart the stage. The corrected version jumps with Space after a directional press or a released roll. Tab and Shift+Tab still give a focused menu button its normal keyboard controls.
- To check a recovery rather than another perfect replay, the player took the low road without Teddy. After 04 the book showed three toys, three stamps and 3,750 points. Reloading and replaying 01 from the book filled the empty place, raised the score to 4,000, awarded the first pin and kept 05 open.

### First impressions over a slower connection

On a local server with a simulated 6 Mbit/s link and 65 ms latency, the first hill originally cycled through different illustration styles. In one cold load the full panorama arrived around 3.9 seconds, the rock texture at 8.2 and the last plants at 9.2. A single smaller sheet now supplies the same composition while the full files load two at a time. The next landscape goes ahead of decorative details. The portable edition skips the additional sheet because its images are already embedded.

One subsequent cold run received the preview in 1.378 seconds, the full Junction landscape in 2.846 and the next landscape in 2.888. The full-size plants still took 10.842 seconds. The browser playtest started immediately, responded to visible cues with a programmed 121 ms wait and cleared all four Junction stages for 4,000 with 12 tickets. Among 1,266 intervals, 19 active-play gaps exceeded 34 ms and the largest reached 71.3 ms. The largest post-finish gap was 192.1 ms when the first reunion opened. These are local emulation measurements from a development build.

The glowing progress bar now fills by scaling a fixed rail and the rescue badge is prepared for its small scale animation. A separate set of cold starts on stage 04 showed an image decode on the main thread and two long raster passes when the reunion opened. I moved the full postcard decode earlier and switched the cream paper to a linear gradient. In the isolated trials the longest gap at the end dropped from 298–351 ms with radial paper to 158–178 ms with the new paper and early decode. First use can still hitch on this host.

### Tracking down a missed frame in the boiler

Both a full ticket tour and a separate CPU-throttled run paused at about 1.98 seconds into 19. The gaps were 122.8 and 123.2 ms. The game callback itself took 1.4 and 3.7 ms respectively. An isolated Edge trace put the delay on the graphics thread as the first piston entered the frame.

I played the stage in fresh browser sessions with a 2× CPU slowdown, varying one part of the drawing at a time. Removing only the oval reflection on the lift got rid of the stall there. Replacing just the pipe gradient or the lift’s metal gradient still produced a gap. The updated renderer paints the original ellipse with its original colors to a small canvas for each of two sizes and two states. The reflection moves with the piston. The steam still animates independently.

The longest interval between 1.70 and 2.30 seconds in two unmodified trials was 176.1 and 180.6 ms. In four trials with the cached reflections it was 18.7, 18.6, 18.3 and 18.6 ms. The entire boiler stage peaked at 18.8 ms on both subsequent full runs. These figures describe one repeatable stall. The test host can stall for other reasons. One of the earlier isolated trials had an unexplained 2.39-second gap near startup.

I checked the playfield at the same moment on the first piston before and after the change. FFmpeg’s structural similarity score was 0.999985 on the 320 × 568 capture and 0.999990 on the 1440 × 900 capture. I also inspected the glow and the steam visually. This checks the fidelity of a rendering change at one instant.

### Real-time touch runs

Both runs below used Edge at 320 × 568 with a device pixel ratio of 3 and sound on. A script read the prompts on the rendered controls, waited, then sent touch events. It could neither advance the browser clock nor see Pip’s position. Both runs cleared 20 stages with all 20 toys and 20,000 points. The high route also earned all 60 tickets.

| Measurement | Project, ticket route | Offline file, ordinary route |
| --- | ---: | ---: |
| Programmed response delay | 117 ms | 81 ms |
| CPU slowdown | None | 2× |
| Intervals sampled | 6,980 | 6,829 |
| Highest per-stage 95th percentile | 18.4 ms | 18.4 ms |
| Gaps over 34 ms during play | 8 | 8 |
| Longest gap during play | 87.7 ms | 89.6 ms |
| Gaps over 34 ms once clear | 4 | 6 |
| Longest gap once clear | 157.7 ms | 142.1 ms |

The longest gaps were at the beginning of 01 and when the first reunion opened. The counts distinguish intervals beginning with the stage-clear prompt from those beginning during gameplay. This local measurement includes browser scheduling, rendering and the test harness. The row of 95th percentiles is the largest of the 20 per-stage values in each run.

### Build and input checks

The game passed 94 focused tests and all 849 tests in the 33-suite arcade run. I extracted the game archive into an empty folder, reran the focused tests and replayed the input log. The portable HTML built there matched the playable file byte for byte. The compact sheets matched at 404,400 bytes for the map and 341,230 for the opening.

The integrated project and the offline file each finished all 20 stages using keyboard at 1366 × 768 and emulated touch with reduced motion at 390 × 844 in Edge. Both tours collected all six pins, checked pause and focus behavior, changed ride speed, raced a ghost and reloaded with the collection intact. Separate recovery and Nonstop runs checked both builds. The controlled browser tours use scheduled keyboard or touch events. The timing sweeps use the simulation directly.

The regular campaign cleared at 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1440 × 900 and 3840 × 2160 in Edge. A separate display-clock tour reached the end with 20,000 after loading an older save. The catalog check opened the featured game and checked the cover, rating and leaderboard links. The scoring tests used a local mock. No public score was sent.

I repeated the offline keyboard tour in Firefox 150.0.3 at 1280 × 800 with a controlled browser clock. The ending awarded Golden Pip. After reloading, the route map retained all 20 toys, 20 stamps, six pins and 20,000 points.

For the offline art book I checked the before-and-after slider, image zoom, all 20 landscape views, the eight studies, 26 other game files, 14 in-game views and 60 study pairings at five window sizes. Both comparison images fit above the descriptions on the 320 × 568 screen.

### Watching and listening

The movie plays the recorded keys against the integrated game from the extracted source. A fixed browser clock keeps the action at game speed during capture. The opening and result cards are held long enough to read. The game’s Web Audio nodes run against that timeline using an offline audio context. The game opens with sound off and the recording switches it on.

All 20 finishes matched the keyboard log. The video contains 4,696 frames at 1440 × 900 and 30 frames per second. Audio and video run for 156.53 seconds. The finished file decoded without an error and all 20 chapter names and boundaries matched the stage timeline. I inspected a frame from each stage and each reunion. I listened to excerpts from the opening, the beetle crossing and the summit. The rolling beat, rising ticket sounds and finishing chime were distinct. The encoded audio peaked at −1.7 dBFS. An optional train whistle sample could not be saved, so the game keeps its synthesized effects.

## How to reproduce

From the repository root, with Node and Jest installed and Playwright available to Node, run the checks below. See [Testing](../../rattletrap-express/TESTING.md) for the expected behavior and existing campaign routes.

```sh
npm test -- --runInBand rattletrap-express
node tools/rattletrap-cues.cjs
node tools/rattletrap-cues.cjs --phases
node tools/rattletrap-cues.cjs --phases --bonus
node tools/rattletrap-cues.cjs --vary
node tools/rattletrap-cues.cjs --boiler
node tools/rattletrap-tickets.cjs
node tools/rattletrap-tickets.cjs --nonstop
node tools/rattletrap-tickets.cjs --rescue
node tools/rattletrap-live.cjs 117 --bonus
node tools/rattletrap-smoke.cjs --catalog
node tools/rattletrap-portable.cjs
```

The portable builder produces an offline HTML file in `node_modules/.cache/rattletrap-express`. Pass a destination ending in `.html` to choose a different file. Set `RATTLETRAP_FILE` to the exported path to repeat the keyboard and emulated-touch test on the export. With that variable set, `node tools/rattletrap-live.cjs 81 2` repeats the throttled run. Run the timing checks separately.

The source ZIP also contains a standalone `replay.cjs` script. Run `node replay.cjs` from its root to check the recorded keyboard route or `node replay.cjs --render` to export a chaptered movie with Playwright and FFmpeg. The latter reads the recorded input list, sends the keys to a browser and checks each finishing tick, score, ticket strip and fall count.

## Art direction

The eight [ImageGen concept plates and full prompt set](PROMPTS.md) cover the opening, the four later regions, controls and menus, movement and feedback, reunions, machinery, water and ice crossings, and the suspension systems. The 46 game WebP resources include an original painting for each stage, sprite sheets, surface materials, title lettering, a carriage interior for Pause, two compact sheets for the map and opening, and the catalog cover. The game crops sprites at runtime and draws moving props, markers and tactile surfaces at their simulation coordinates. The camera shows a changing segment of the panoramic painting, with atmospheric layers, foliage, smoke and sparks moving independently.

The seventh concept is based on two captures from play. In Washout Wall the moving river now passes behind the supports, with spray breaking at the rusted foot of the wall. On the snow chute the roof stays level until the catch. The runners then settle to the track angle over 96 world units. The pivot is at Pip’s feet while riding, so the visible surface and the collision line still meet. The angle comes from the 120-unit descent divided by the 880-unit travel of the roof. The pitch does not change the flight or the steering test.


The eighth study started with a cable that ended in midair in 11. Two wheeled hangers now suspend the carriage from a continuous cable. Each beetle has a hinged wing behind a saddle whose rim follows the landing line. The hive travels between illuminated guide posts in 12 and the freight cables run through brass pulleys in 13. Farther along, the fans turn, trestle ties fall with the deck and the rival handcar sits lower on its rails, clear of a ticket. These details leave the race timing intact.

Magnifying the final crossing exposed daylight between the wheels and the rail. In each of the four carriage sprites, the rim ends at row 238 of a 245-pixel crop. With the top of the crop set 16 units above the roof and the full sprite drawn 189 units tall, the wheels end 168.37 units below the roof. I raised the steel track by two units and the snow bed by three and added a small shadow at each wheel. The suspended carriage has no track shadow. I checked the result in a second capture of the same wall kick.

The wide layout gives Pip more room to see the next landing. The phone layout moves the action cue above the thumb buttons and preserves the tap targets. The controls and text stay live and selectable where appropriate. In the first four reunions each rescued toy rises from its tag to the waiting camper. A missing tag gives the stage number. The final station shows the four Summit passengers exiting with the toys actually recovered. Procedural fallback artwork is retained for unavailable images.

In the separate art book, drag the divider to reveal the old and new versions of each course. **Study & game** pairs the eight design studies with the finished game, from the gold ticket illustration to the articulated suspension. **Panorama** shows the whole painted landscape for the selected course.

The result is a stylized 2D game. The most useful next evaluation is to watch a new player discover the winged ticket, solve the release-and-dive sequence without a hint from another person and choose whether to replay for a stamp. Human enjoyment, physical phone performance and comparison with a particular production standard remain unmeasured.

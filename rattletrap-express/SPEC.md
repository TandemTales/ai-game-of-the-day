# Rattletrap Express · campaign and module contract

On December 14, 2026 Pacific the user selected number 1 on the replacement platformer slate (653e84a). Preserve the following scope. The twenty authored stages, both unlocks, the ending and the replay loop are implemented on dev. The original scope remains the release contract.

## The ride

Pip, a little armadillo, sees the camp train pull out without its driver. The campers are asleep, the toys have spilled out of the baggage van and the last car is already rounding the bend. Catch up, get the passengers back together and put the brakes on before Redline Summit. Each stretch moves from outdoor shortcuts to a stunt on the train. Every four stages open another page of the passenger book and an illustrated reunion. The final station reflects which toys came home.

## Content checklist

| Stretch | Four platforming stages |
| --- | --- |
| Rustbucket Junction | 01 Smash through the station and catch the caboose. 02 Jump the gaps between separating baggage cars and brake on the mail sack. 03 Dive through a hayloft to catch a track below the bridge. 04 Bounce up a stack of tilted luggage drums to uncouple a runaway cart. |
| Pickaxe Mesa | 05 Bank off a canyon wall onto a narrow ledge above a washout. 06 Outrun a rolling ore wheel through a split tunnel. 07 Land on opposite ends of tipping mine skips to build a ramp. 08 Catch a passing ore bucket and break out of the quarry through a boarded skylight. |
| Honeycomb Heights | 09 Stick to a honey wall and spring off above the thorns. 10 Skim sticky patches by rolling across wax drums. 11 Bounce between the backs of rising beetles to reach a hanging carriage. 12 Break the wax plugs in a falling hive and ride the freed platform to the train. |
| Highwire Pass | 13 Cross swaying freight hooks as the train turns below. 14 Dive beneath a gust and roll through a wind tunnel upside down. 15 Cut across a collapsing trestle by bouncing between support drums. 16 Race a rival on a handcar and take the high track to reach the points first. |
| Redline Summit | 17 Sprint along the train’s shadow to jump aboard at the only low bend. 18 Steer a detached roof down the snow chute and leap clear at the fork. 19 Punch through the boiler car’s false floor and climb its vent-driven platforms. 20 Chase the runaway engine up three switchbacks, land on each brake pedal and roll the campers safely into the station. |

- [x] Give each stage its own start, route, recognizable goal and authored hazard or traversal problem. Make short failures recoverable. Gate the next stage on a finish. A rescue or speed challenge stays optional.
- [x] Save active stage and safe checkpoint, unlocked moves, delivered toys, three-hit chain stamps, best attempt scores and passenger reunions. Reopening earlier tracks must retain later unlocks.
- [x] Award wall kicks at the quarry and sticky rebounds in the hive. Both unlock previously unreachable roof shortcuts. Teach the move on a safe landing before a required use.
- [x] Climb all three final switchbacks, land on three brake pedals, slow the engine visibly and let the campers disembark into the station with their recovered toys. Return to the route map after the ending.
- [x] Per-stage 600 for finishing, 250 for delivering the lost toy on this attempt, 150 for linking all three marked impacts without stopping. Sum independent single-attempt bests up to 20,000. Preserve a collected toy and earned chain stamp separately even when scores tie. No grinding or merging bonuses between attempts.
- [x] Desktop, touch, pause, instant restart, local resume, offline disk operation and an explicit online rank and post flow.
- [ ] Human play, listening, actual devices, sustained performance and independent shipping review. Record each kind of evidence separately.

## Physics and opening

Classic scripts expose window.RX. Use a deterministic fixed step, world pixels, positive Y down. Position is the centre of the feet. Keep the contact shape stable through roll and uncurl. Buffer jump just before landing and allow a short grace period after an edge. Inherit a carriage's horizontal movement while standing on it. Test descending feet against the top of one-way platforms. Draw and collide with the same slopes, moving cars, breakable boards and drums. Rendering and particles never modify the solver.

Arrows or A/D run. Space jumps. Holding Shift tucks into a forward roll with downhill acceleration. Releasing gives grip. A fresh airborne press dives. Use separate Left, Right, Jump and Roll touch buttons with simultaneous pointer input. Allow a held roll alone to take the opening hill. Offer a single obvious action before a new challenge, and keep the destination and takeoff in view. On a miss, direct the player to the recovery route or a quick checkpoint retry.

01 opens on a red hill with a wooden station barrier. Smash the boards, ride the roof lip, clear the gap, hit the luggage and rebound from a drum. Jump onto the moving caboose. A lower path lets a slower player get back aboard. 02 uses separating carriage roofs and an actual stop on the mail sack. Later drum stacks reflect a dive on an angled surface. Weakened floors yield to dives. Add moving supports and environmental forces only with the authored stages that teach them.

## Ticket routes and replay

Each of the 20 stages has a three-ticket flight. The winged ticket grants one extra jump in the air. Require a fresh Jump press and give normal grounded jumps, rebounds and dives priority. Gold arrows indicate a different takeoff in 07, 09, 11 and 14. Leave the ordinary rescue and all 1,000 points available without the extra jump. A fall resets an unfinished strip. Protect a complete strip for the rest of the attempt and save its stamp on finishing. The passenger book awards a regional pin for each set of four stamps and Golden Pip for all 20.

Keep the original journal compatible with earlier saves. Store stamps separately from scores. Record a clean time from the first input in 120 Hz simulation ticks, excluding pause, and save a compact trail for the best clean attempt. After a fall or a restored checkpoint allow normal progression and rewards but no time record. The optional ghost is visual only. Switching between 50%, 75% and full ride speed changes the clock rate for the whole scene, with the same physics step throughout. Nonstop ride carries a held roll into the next stage within each region and stops for each reunion.

The wing is a single vertical impulse. Use forward speed and the last ticket to give fast and slow taps a range of good arcs. Leave horizontal movement, gravity, the world and steering under normal control. The first steam vent carries the two nearest tickets. The second carries Cinder. Draw and collect at the same positions. When the takeoff press is still held, ask for release first and light Jump again for the second tap.

The map shows the campaign panoramas as small route previews. Pause puts Pip in his carriage and freezes the clock. A result ticket shows the three pickups from that attempt, the saved stamp status, a time comparison and the toy. Every fourth stop instead shows the reunion and any new enamel pin.

Each of the first four reunion postcards returns only the recovered toys to the campers. Nameplates on the postcard identify the stage of any missing toy. The passenger book links to the first missed toy and first incomplete ticket strip among cleared stages. A replay fills an empty place without erasing later unlocks. With reduced motion on, each reunion shows its final frame immediately.

## Single-file ownership

| File | Owner | Responsibility |
| --- | --- | --- |
| index.html | Lead | DOM, accessibility, in-game help, arcade and board links, ordered classic scripts |
| assets/js/tracks.js | Course designer | Stage data, terrain, moving roofs, props, checkpoints and goals |
| assets/js/logic.js | Gameplay | Fixed-step contacts, braking, jumps, dive, score, safe state and campaign progression |
| assets/js/advice.js | Gameplay | Action cues and input windows on the main and aerial routes |
| assets/js/illustration.js | Environment | Local image loading, atlas regions, sprite drawing and fallback readiness |
| assets/art/*.webp | Environment | Twenty landscape paintings, sprite sheets, cover, title and materials |
| assets/js/art.js | Environment | Illustrated railway landscape, station, bridges and train |
| assets/js/render.js | Animation | Camera, rider, animation, pickups and impact effects |
| assets/js/audio.js | Sound | Local synthesis, impact chords, train and mute lifecycle |
| assets/js/game.js | Lead | Input, clock, save and restore, menus, stage flow, score API |
| assets/css/game.css | Interface | Responsive game shell, controls, focus, captions and reduced motion |
| ../__tests__/rattletrap-express.test.js | Lead | VM rules, valid routes, checkpoint recovery, scoring and replay |
| ../tools/rattletrap-smoke.cjs | Lead | Local browser and catalog exercise |
| ../tools/rattletrap-cues.cjs | Gameplay | Reaction delays, varying input timing and starting phases |
| ../tools/rattletrap-tickets.cjs | Lead | Full ticket, record and pin tours with keyboard and touch |
| ../tools/rattletrap-live.cjs | Lead | Real-time emulated touch tour using control prompts |
| ../tools/rattletrap-sheets.cjs | Environment | Rebuild the map and opening preview sheets |
| ../tools/rattletrap-portable.cjs | Lead | Offline single-file edition |

Each specialist edits only its owned file and reports cross-file needs to the lead. Load tracks, logic, advice, illustration, art, render, audio, game in that order. Illustrated Canvas art, procedural fallback, system fonts and Web Audio must run locally from file URLs. The only remote calls are leaderboard requests after explicit input. GET /api/leaderboard/rank?gameId=rattletrap-express&score=N before a matching, confirmed POST to /api/leaderboard/submit. Reject failed, stale or mismatched ranks. Back to Arcade goes to ../index.html. Local play survives unavailable storage or networking. The single-file edition embeds the entire game and omits external navigation and posting.

## Art, sound and sequence

Use railway poster silhouettes, layered mesas, cream smoke and bright enamel engines against a turquoise sky. Pip has a patterned shell, pointed nose, visible feet and a striped tail that stretches on braking. Curling dust, flying planks and spring squash show changes in momentum. Give each marked hit a rising note in the locomotive boogie and a visible flash. Separate whistles, toy chimes, footfalls and the final station chord. Evolve the palette and skyline across quarry machinery, golden hive cells, exposed cable heights and snow.

Days 1–2 tune the station, ramp and moving roof. Days 3–5 finish Junction and Mesa with persistent wall kicks. Days 6–8 deliver Heights and Pass, sticky rebounds and earlier return routes. Days 9–10 complete Summit, reunions and scoring. Days 11–14 verify all routes, camera, mobile timing and sound, then run independent comparisons. Retain the full scope if the dates slip.

## Distinctness from existing games

| Arcade game († unlisted) | Rattletrap decision |
| --- | --- |
| aurora-tower-defense · elemental tower defense | Launch from a slope |
| bastion-builder · formation strategy | Brake on a moving carriage |
| bayou-brawlers † · scrolling brawler | Smash a route through a floor |
| core-crisis · survival shooter | Outrun a rolling wheel |
| crimson-descent † · thruster landing | Earn jump distance by rolling |
| emberfall-gauntlet · arena combat | Escape a collapsing trestle |
| gearwell · falling blocks | Rebound from angled drums |
| ironwake · mech demolition | Convert a breakthrough into a jump |
| lumen-pinnacle † · pinball | Uncurl and run on a moving roof |
| midnight-menagerie † · deck-building roguelike | Chase a runaway train on foot |
| neon-brick-breaker · paddle arcade | Choose when to dive through terrain |
| nova-striker · scrolling shooter | Follow a lower track after missing a jump |
| paradox-vault · time-loop stealth | Keep speed through a branching course |
| prism-warden · mirror-shield adventure | Choose a surface to rebound from |
| pulse-loom · lane rhythm | Match a moving roof’s speed |
| signalbreak · squad tactics | Chain impacts with continuous movement |
| stormhook · grapple platformer | Build speed through ground contact, then steer a ballistic jump |
| tidelock † · territory capture, on hold | Ride a detached roof |
| turntide-links · adventure golf | Steer before and after takeoff |
| zephyr-circuit · kart racing | Dismount a roll to land on foot |

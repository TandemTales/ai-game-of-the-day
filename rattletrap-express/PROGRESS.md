# Rattletrap Express · development log

## December 14, 2026 Pacific · selection and intent

The user explicitly chose #1 on the replacement platformer slate. Begin the full design contract, then make the first descent immediately playable. Prioritize the feel of rolling down the hill, smashing through the station and catching the moving caboose. Add a safe recovery, a toy, a three-impact route, score, resume, desktop and phone controls. Feature the game on dev only after verifying the playable. The first eligible release Saturday is December 26 Pacific.

- [x] Rustbucket Junction 01–04 · station, baggage gaps, hayloft dive, drum ascent
- [x] Pickaxe Mesa 05–08 · wall bank, ore chase, mine skips, bucket escape
- [ ] Honeycomb Heights 09–12 · sticky walls, wax, beetles, falling hive
- [ ] Highwire Pass 13–16 · hooks, wind, broken trestle, handcar race
- [ ] Redline Summit 17–20 · boarding, roof, vents, three brakes and station reunion
- [ ] Twenty optional toys and three-impact chains, wall kicks, sticky rebounds, return routes, persistent bests and finale
- [ ] Whole tour verification, independent reviews, first-time human play, device, performance and listening checks

Build in that order and leave the first playable notice up until the full scope exists. No discipline has a critic verdict yet.

### Contract and first two stage routes

Wrote the full SPEC and testing plan before starting the runtime. Tracks and deterministic rules cover the station roll, lower recovery, moving cars, toy collection, chain, checkpoint and mail-sack brake. Eight focused tests pass, including two 1,000-point routes and both checkpoint starts. The rules are ready for the interactive build. Verify readability and touch timing in a real browser before rotating Featured.

### First playable · 02/20

01 Catch the caboose and 02 Special delivery now have playable touch and keyboard routes, scored toys, three-hit chains, moving roofs, fast retries, checkpoint saves and a stage picker. Hold Roll to drive the first descent. Jump for Teddy at the cliff, then time four baggage gaps and release to stop on the mail sack. The conductor, passenger reunions and remaining eighteen stages are pending.

The first arcade run passed 763/763 across 33 suites. Added a ninth focused test after shortening the end of the low road to keep it under every caboose position. All nine pass. Fixed the station number over the sign and the landscape controls over the recovery path. An early test sent touch-up for Roll instead of Jump. Traced the pointer events, corrected the harness and reran the two-finger path. Edge passed both stages at all six sizes with a controlled frame clock, including both toys and chains. Inspected screenshots from each size. No game console errors or horizontal overflow. Tested disk recovery with blocked storage, checkpoint reload, pause, restart, rejected rank and 2,000 rank GET then POST locally. No public score posted. Next verify the dev feature. Human play, physical phones, audio listening, performance and critic comparisons remain open.

### Takeoff readability

The real-time opener initially earned 750 when the polling delay put the jump beyond Teddy. A takeoff sweep found x 2630 through 2810 safe for the high route at continuous roll. Marked a green strip from 2635 to 2810, cued the jump there and eased the portrait camera ahead until the caboose enters the view. The prompt check now listens every animation frame. All 36 sampled jumps along the strip earn 1,000. Rechecked 320 and 390 screenshots for roof visibility. The full rerun passed 764/764 across 33 suites before adding this strip test. All ten focused tests and the six-size browser tour passed after the adjustment, including a real-time Edge run reaching 1,000 from the local catalog.

### Featured on dev

Rotated the preview into Featured with original SVG art and matching rating, game and leaderboard IDs. Turntide Links retains its library entry. Inspected the 390-pixel cover. Catalog entry and both sets of links passed in Edge and the final two-game rerun passed 99/99. Next build stage 03 with a dive through the hayloft and a playable lower track, then stage 04 with directed drum rebounds and the runaway cart. Keep both first-stage routes playable. The campaign, comparison and release gates remain open.

### December 14 Pacific · Junction continuation

Build 03 with an intentional dive through the loft and a lower rail recovery, then 04 with angled drum launches and the cart coupling. Verify optional mastery, checkpoints, replay, the first reunion and keyboard and phone routes. Keep the preview on dev and preserve the remaining four regions.

### Rustbucket Junction · 04/20 playable

03 requires a fresh airborne Roll over hay. Breaking through opens the lower railway with a checkpoint and a jump to Peep. 04 adds angled rebounds, a low recovery, optional dive height for Scout and a lever on a moving cart. The passenger book opens at the first reunion, reflecting all saved toys including rescues on replay. These four stages are playable. Return shortcuts, later unlocks, 16 stages and the ending remain open.

16/16 focused tests including takeoff windows, standstill retry, safety path, old-save upgrade and 4,000-point replay. A six-size local Edge pass reached 4,000 with keyboard and emulated touch, tested the map after reload, local GET before POST, disk play and catalog start. No live scores. Initial side-by-side reviews both lost to Donkey Kong Country Tropical Freeze, Sawmill Thrill. The environment needs clearer separation of background train and hay from real collision surfaces. The animation review found Pip hard to read in flight and the two impact effects too similar. Randomized stills are recognizable so blinding was limited. No discipline certified.

### December 14 Pacific · Junction review and handoff

Fixed the stage picker dropping a key before the browser dispatched the close event. A trace showed Shift arriving while Pip stayed at x 110. A separate timing sweep found an immediate release after takeoff could leave the first drum out of reach. Delayed the release cue and show when to dive. Real-time keyboard play from a two-stage save now follows those cues through both new stages for 4,000. Arcade Jest passed 771/771 in 33 suites, then the final focused rerun passed 16/16. The final Edge pass repeated the four routes under a controlled clock at all six sizes, without console errors or horizontal overflow. Inspected captures at every size. No human play, actual devices, listening, sustained performance or shipping review yet.

Both reviewers still favored Donkey Kong Country Tropical Freeze overall in rounds two and three ([outdoor](https://www.mariowiki.com/File:Sawmill_Thrill1.jpg) and [indoor](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg) references). The final environment comparison favors Junction for route clarity after recessing the bales, removing the false landing and adding the missing cart trestle. Timber, metal and atmospheric depth still lose. Animation and effects won pose and hit readability with the curled face, scarf, squash, reaching paws, contact flash and plank burst. Material response, reflected light and the paired debris still lose. Stills cannot establish motion timing. Keep both reviews open.

Next implement 05 in Pickaxe Mesa. Teach a persistent wall kick on a safe ledge, bank above the washout and open an earlier roof shortcut. Update the region labels and stage picker, and keep the Junction reunion accessible. Then build 06, the rolling ore wheel and split tunnel. Continue the full checklist before further cosmetic rounds.

### December 15 Pacific · Pickaxe Mesa intent

Build the safe wall kick lesson and canyon crossing in 05, keep the move on replay for an earlier roof route, and carry the Junction reunion into the region picker. Then build the split tunnel chase in 06. Check legal routes, saves, scoring and six browser sizes. Keep the preview on dev.

### Pickaxe Mesa · 05/20 playable

Clearing Junction unlocks wall kicks on new and older saves. The first wall waits for Jump, the second catches a leap across the washout, and a final jump delivers Spike. In 03 Jump at the teal strip for a roof run to Peep or keep the original green route. The map groups stages by region and keeps the Junction portrait. The quarry and rider passes include groundwork for the mine chase. Next wire up 06.

20 focused tests passed. A controlled Edge tour reached 5,000 on all six layouts including local rank before post at desktop, emulated touch, reload and disk play. Inspected the phone ledge, brace, launch and crossing. Initial randomized comparisons favored Donkey Kong Country Tropical Freeze [Cannon Canyon](https://www.mariowiki.com/File:Cannon_Canyon1.png) in environment and [impact](https://www.mariowiki.com/File:Cannon_Canyon2.png) in animation. Our routes and poses read well, but unsupported rails, repetitive water, scarf clipping and weak reflected light need work. Recognizable styles limit blinding. Motion and human play unverified.

### Washout review pass

Added visible rail supports, quarry machinery, foam and surface movement. Lifted the scarf above the landing and used the kick path to draw a tapered wake with reflected color. Both visual reviews remain open pending another comparison.

### Pickaxe Mesa · 06/20 playable

The wheel accelerates from rest at the first move, pursues along an axle guide across gaps and resets with the safe checkpoint. First green takes the shelf for Coal. A later jump clears the low gap. The routes merge for two more jumps and a moving train. Keep Roll held in flight. The high route earns 1,000 and the lower run can retain all three impacts for 750. Corrected a misleading jump cue on approach to Coal.

23 focused tests pass including both forks, misses, a wheel catch, saved unlock and score. The controlled six-size tour reached 6,000, reloaded, took the roof back in 03 and checked local ranking. 05 rounds two and three win directional clarity, but both still lose to Cannon Canyon in materials and particle depth after the bucket, mill and spark adjustments. 06 first comparison loses environment and effects to [Crumble Cavern](https://www.mariowiki.com/File:CrumbleCavern.png) and [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg). Repeated lamps and the wheel throwing sparks above gaps need another pass.

### Mesa review and replay checks

The ore seam, hoist and sunlit exit separate the three beats of the chase. Moved sparks onto the guide over pits, picked up lantern light on the wheel and anchored the exit wire and scarf after the second review. The live-clock local keyboard run from Featured and a two-stage preview save reached 6,000. The new 390 and 1440 controlled checks verified lower route entry, a wheel catch, motionless reload, 600 checkpoint finish and retained 6,000.

Final randomized comparisons of 05 and 06 still lose both disciplines. Route and impulse clarity are strengths. Cliff strata, timber shading, contact shadows, smoke, and light response remain weaker than the Donkey Kong Country Tropical Freeze references above. No glaring blocker in sampled stills. Recognizable styles limit blinding and screenshots cannot prove motion quality. No AAA pass.

### December 15 Pacific · 06/20 handoff

Arcade Jest passed 778/778 across 33 suites. The final focused run passed 23/23. Repeated the six-size controlled Edge tour on the final art, including touch emulation and keyboard, 6,000 points, local rank GET before POST, file play, and no game console errors or horizontal overflow. Inspected PNGs from 320×568 through 3840×2160. The hosted dev preview matched all ten checked files after propagation. In a fresh 390×844 Edge context, Featured Play reached 1,000 and resumed at 02. Using a two-stage preview save, real-time emulated touch followed cues through 03–06, verified the Junction portrait, and reloaded at 06 with 6,000. No public scores posted. Physical devices, first-time human play, listening, performance and independent shipping review remain open.

Next implement 07 with opposite-end landings tipping the mine skips into a ramp. Then 08 needs a moving ore bucket, boarded skylight and the Mesa passenger reunion. Keep the first reunion accessible. Fourteen stages, later progression, sticky rebound routes, and the finale remain. Keep FIRST PLAYABLE on dev. No release tonight.

### December 16 Pacific · Mesa intent

Build the paired tipping skips in 07 and the moving bucket and breakable skylight in 08. Keep both passenger reunions accessible. Check replay, checkpoint recovery, scoring and responsive controls on dev.

### Pickaxe Mesa · 08/20 playable

Land on the gold left and right halves of two pivoting skips to raise the launch rail. In 08 catch the swinging bucket, jump while rolling to shatter the skylight, then jump again to board the train. Added Gizmo, Sunny, synthesized hit sounds, a second reunion and both portraits in the map. Earlier ledge and train positions dropped some jumps from green. A sweep after moving both caught all 1,188 sampled bucket and jump timings. All 29 focused tests pass, including misses, checkpoint restarts and separate stamps. First responsive preview reached 8,000 at 320 through 1440. Final browser checks pending.

Both first randomized visual comparisons favor Donkey Kong Country Tropical Freeze. [Cannon Canyon](https://www.mariowiki.com/File:Cannon_Canyon1.png) wins the environment, particularly the materials around the exit. Separate the green jump prompt from the engaged skip and ground the shelf in the quarry. [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg) wins effects. Splinters cover Pip, missing reflected light and impact shadow. Recognizable styles limit blinding.

### Missed jump and rescue checks

A simulated late jump from the flat rail reached the train without both tips and stranded Pip there. Raised the train so only the lifted ramp has the height. Moved Gizmo to reward the green jump while allowing a late 750-point finish. Added a regression for the blocked route and uncurled jumps into the boards. All 30 focused tests pass. Extended the browser tour to reload both checkpoints at phone and desktop sizes.

### Mesa review · environment pass

Separated the two gold landing zones, copper engaged surfaces and green takeoff arrows. Anchored the shaft to the shelf, removed the hinge crossing the rider and added an irregular lit rim after the boards break. First pass at 320 confirms the color change and clear exit. All 30 focused tests passed.

### Mesa review · effects pass

Added reflected light on the shell, a contact shadow, smoke on takeoff and a wider plume of splinters and dust. All 30 focused tests passed. Round two still loses both comparisons. Copper improves the takeoff cue and the shards clear Pip's face. The rock below the exit looks landable, cables cross the launch arc and the smoke needs more variation.

### Flight paths

Raised the cable and empty buckets above Gizmo and the launch, and lowered the fractured rock behind the actual landing. Inspected revised frames at 320, 390, 844, 768 and 1440. The runner now clears both silhouettes. 30 focused checks passed.

### Smoke and splinters

Tapered the ramp plume, varied spark size and depth, moved the forward board up and out. All 30 focused checks passed. Round three environment comparison against both Cannon Canyon stills and Sawmill Thrill favors our route clarity. Cliff and timber detail, repeated silhouettes, shadows and surface lighting still lose overall. No glaring readability blocker in sampled frames.

### December 16 Pacific · 08/20 handoff

Arcade Jest passed 785/785 in 33 suites. Final focused rerun passed 30/30 with the two-region save check scoped to the first eight cards. The Edge tour reached 8,000 points under a controlled clock at six sizes from 320×568 to 3840×2160. No game console errors or horizontal overflow. Verified keyboard and emulated touch, checkpoint scores, file mode, rejected rank and local rank before submit. Real-time keyboard cues passed. Repeated 07 and 08 at all six sizes on final art and inspected PNGs across those sizes.

Hosted dev matched all ten checked files. Featured Play reached 1,000 and resumed at 02. A two-stage preview save then ran through 03–08 in real time with emulated 390×844 touch, both reunions and 8,000 after reload. No public score posted. Physical phones, human first play, listening, performance and independent shipping review remain open.

The final separate effects review compared 15 randomized pairs at 320, 390 and 844 against [Cannon Canyon](https://www.mariowiki.com/File:Cannon_Canyon2.png) and Sawmill Thrill. Poses and routes read clearly but smoke depth, light on debris and weight on contact still lose. No AAA pass. Stills cannot establish timing.

Next build 09 in Honeycomb Heights. Unlock sticky rebound after Mesa for fresh and upgraded journals. Teach a safe stick and spring before thorns and open an earlier return route. Then 10 needs rolling over wax drums to skim sticky patches. Preserve all eight routes and both passenger portraits. Twelve stages and the finale remain. Keep FIRST PLAYABLE on dev.

### December 17 Pacific · Honeycomb Heights intent

Build 09 with a safe sticky rebound lesson and an earlier replay shortcut, then 10 with wax drum skims. Check older saves, checkpoint retries, the original routes and both reunions before updating the preview.

### Honeycomb Heights · 10/20 playable

09 introduces a honey wall on a safe deck. Pip can wait on the face, then spring forward with a fresh Jump. The second face leads over thorns to Nectar and the train. In 10 rolling across three wax drums skims sticky patches that slow a walking Pip. Jump the two gaps for Buttons. Each stage can earn 1,000, and a checkpoint retry can still deliver the toy for 850. Completing Mesa unlocks the move in existing journals. The amber strip in 05 opens a honey route to the rooftop, and the map retains both reunion portraits.

The focused suite covers the two routes, a held Jump, falling past thorns, wax drag, checkpoint scores and the unlock on replay. Next build 11 around rising beetles and a hanging carriage, then 12 around the falling hive, wax plugs and the Heights reunion. Keep FIRST PLAYABLE while the ten later stages and the finale are in development.

### Honeycomb Heights visual review

The independent reviewer inspected nine randomized environment pairs and thirteen effects pairs, including actual keyboard play. Canopy Chaos and Windmill Hills from Donkey Kong Country: Tropical Freeze still lead on depth, environmental variety and hardware anchoring. Muted the hanging nests, separated the wax drum from the puddle and emphasized individual thorn tips. Comparing motion poses with Sawmill Thrill still favored the reference for grounded contact glints and reflected light. The revised amber wax spray reads clearly and stays close to the rail. Add more contact light and a clearer release at the honey face in a future effects pass. Recognizable styles limit blinding, and stills leave motion timing open.

References are [Canopy Chaos](https://www.mariowiki.com/File:CanopyChaos.jpg), [Windmill Hills](https://www.mariowiki.com/File:Windmill_Hills1.jpg) and [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg).

### December 17 Pacific · 10/20 handoff

The arcade baseline passed 785 tests across 33 suites and reported a worker teardown warning. The final focused Jest suite passed 33/33 for the changed game. All 21 sampled takeoffs in 09 and all 210 paired takeoff windows in 10 earned 1,000. The full controlled Edge tour reached 10,000 at six screen sizes with keyboard and emulated touch, clean game console, disk play and loopback rank before submit. Repeated 09 and 10 on the final art at all six sizes and inspected the captures. At 390 and 1440 the final pass also reloaded each new checkpoint for an 850-point retry and used the honey rooftop shortcut in 05 while retaining the original score.

The first real-time catalog check used the wrong text for the Nectar cue and missed the takeoff. Updated that test to follow the text on screen and report the stage and cue on failure. The live-clock keyboard rerun reached 10,000 through the two new stages. The Cloudflare dev preview matched all ten checked files. A controlled 390×844 touch replay from Featured finished the opener, then upgraded an eight-stage journal, checked both reunions, played 09 and 10, and reloaded with 10,000. The initial live-clock hosted opener timed out. All score submission checks used loopback.

Physical phones, first-time player feedback, listening, sustained performance and independent shipping review remain open.

### December 18 Pacific · Heights intent

Build 11 around rising beetles and a hanging carriage, then 12 around wax plugs, a falling hive and the Heights reunion. Verify the new routes, checkpoint recovery and existing journals before updating the dev preview.

### Honeycomb Heights · 12/20 playable

Beetle Backstairs uses three moving beetles as a staircase. Rolling landings automatically bounce Pip toward the next platform. An uncurled landing rides the beetle without a chain hit. The middle shelf saves progress before the final jump through Thimble to the hanging carriage.

In Drop the Hive the first two wax plugs open the checkpoint. The third lowers the hive deck toward the train. Jumping to the train with the deck latched or without riding it sends Pip back to the checkpoint. Pollen is on the marked exit jump. The map saves a third reunion portrait with each recovered Heights toy alongside the Junction and Mesa reunions.

The fixed-step grid passed 13,248 fresh routes for 1,000 and 8,496 checkpoint routes for 850 across sampled movement phases and takeoff points. All 38 focused Jest tests passed.

### Heights review · descent framing

The independent critic inspected randomized pairs against Donkey Kong Country: Tropical Freeze. Rattletrap’s green takeoffs and goal flags read clearly on the small viewports. Tropical Freeze led across the pairs on environmental depth, rigging, shadows and contact lighting. The game artwork was recognizable. Still images did not establish motion or sound quality. References were [Canopy Chaos](https://www.mariowiki.com/File:CanopyChaos.jpg), [Windmill Hills](https://www.mariowiki.com/File:Windmill_Hills1.jpg) and [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg).

Pulled the stage 12 camera back to keep more of the lower train in frame with Pollen and the takeoff strip. Added contact glints and an offset shadow to the falling guide shoe. Shortened the beetle contact flash and muted wing highlights after a bounce while retaining the numbered destinations. The follow-up critic saw the train windows, gap, takeoff strip and toy together on the three smallest screens. Sawmill Thrill still led on cast shadows, material detail and impact lighting.

### December 18 Pacific · 12/20 handoff

Arcade Jest passed 793/793 across 33 suites, with 38 Rattletrap checks. The controlled Edge tour reached 12,000 across six sizes from 320×568 to 3840×2160. Emulated touch and real keyboard input passed. Inspected the new region captures at all six sizes. The 390 and 1440 checkpoint reloads returned 850 on each new stage and preserved the earlier 1,000-point bests. The full browser sweep also checked file play, old routes, the honey shortcut and loopback rank before submit. A separate real-time keyboard run followed the visible cues through all twelve stages and reached 12,000.

The Cloudflare dev preview matched all ten files. Emulated 390×844 touch cleared the Featured opener, upgraded a ten-stage journal, cleared stages 11 and 12 and reloaded at 12,000 with the Heights reunion. The first hosted readiness check stalled because its polling used the paused game clock. The retry used timer polling. Score submission checks used loopback only.

Next build Highwire Pass 13 around swaying freight hooks, then 14 around the gust and inverted wind tunnel. Keep FIRST PLAYABLE while eight authored stages and the finale remain. Physical device play, first-time player feedback, listening, performance and independent shipping review remain open.

### December 19 Pacific · Highwire Pass intent

Build 13 around swaying freight hooks over the turning train, then 14 around the gust and inverted wind tunnel. Verify both checkpoint routes, the cues on phone-sized screens and the twelve-stage journal upgrade.

### Highwire Pass · 14/20 playable

Freight Hook Crossing introduces manual jumps across three swaying cargo decks. Each green takeoff moves with its deck. Landing while curled earns a chain hit. A fixed deck saves progress after the second hook. The last swing leads to Wicket and the train below.

In Upside Down Draft the gust holds Pip above the baffle until the player releases and taps Roll to dive. Staying curled catches the updraft and grips the underside of the ceiling rail. The player can keep the chain through both contact plates and ride off the far end for Tug. Releasing Roll over the gap returns to the lower-deck checkpoint. Both fresh routes can earn 1,000 and both checkpoint routes can earn 850. Missing the rescue still permits a finish.

The focused suite passed 44 checks, including the older journal, a delayed dive from the baffle and checkpoint recovery. The arcade suite first passed 798 tests across 33 suites. The final focused rerun added and passed the delayed dive and optional rescue regression.


### Highwire Pass visual review

The independent reviewer inspected seven randomized side-by-side pairs using [Windmill Hills](https://www.mariowiki.com/File:Windmill_Hills1.jpg) and [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg) from Donkey Kong Country: Tropical Freeze. Continuous cables now anchor the hook decks. A brighter contact line and glints keep Pip visible beneath the ceiling. The reviewer checked both changes at 320 and 390 and could see Tug and the goal together at the exit. Tropical Freeze still led on material response, layering, shadows and contact lighting. Recognizable styles limited blinding, and the comparison covered still frames.


### December 19 Pacific · 14/20 handoff

The final arcade suite passed 799 tests across 33 suites, including all 44 Rattletrap Express tests.

The controlled Edge tour earned 14,000 at all six sizes from 320×568 through 3840×2160 with keyboard and emulated touch. Checked for game console errors and horizontal overflow. Both Highwire checkpoints reloaded to 850-point runs at 390 and 1440 while preserving the original 1,000s. Inspected the new environments, gust cues, hook destinations, ceiling contacts and final approaches at all six sizes. Refreshed the 320 and 390 captures after the final visual revisions. The live-clock keyboard tour also reached 14,000 from Featured. File play and loopback rank before submit passed.

Cloudflare dev matched all ten checked files. Emulated 390×844 touch cleared the Featured opener, upgraded a twelve-stage journal, finished 13 and 14 and reloaded at 14,000 with the Heights reunion. Score submission checks used loopback only.

Next build 15 across the collapsing trestle and 16 racing the rival handcar to the track points, then add the Highwire reunion. Six authored stages and the finale remain. Keep FIRST PLAYABLE. December 26 is the first eligible Saturday. Human play, physical devices, listening, performance and the independent shipping review remain outstanding.

### December 20 Pacific · Highwire Pass intent

Build 15 around a collapsing trestle and its support drums, then 16 around the handcar race and upper approach to the points. Add the Highwire passenger reunion. Verify the new checkpoint routes, older journals and the previous fourteen stages before updating the dev preview.

### Highwire Pass · 16/20 playable

The Falling Trestle waits for Pip to move, then drops two timber spans. Two drums bounce Pip to a fixed shelf and the third leads to the train. The shelf also catches late jumps so they save before the second span. For Rivet, jump from the second green strip. Race to the Points starts the handcar when Pip moves. Jump to the upper track and roll through the lever before the rival. The lower guide shows the handcar or its direction at the edge of the screen. Missing the points retries from the safe middle deck after saving it. The book records Buttonhook and both new clears, and the stage map retains each region's reunion.

Redline Summit remains in development. Next build 17 around the low bend and train shadow, then 18 on the detached snow-chute roof. Stages 19 and 20 and the station ending still follow. Keep FIRST PLAYABLE on dev.

### Highwire comparisons and adjustments

Independent reviewers preferred Tropical Freeze across the randomized still comparisons. Its joinery, rail materials, staging depth and reflected contact light led. Rattletrap’s numbered rebound order and high track were easier to read. Recognizable game art limited blinding. The comparisons were [Windmill Hills](https://www.mariowiki.com/File:Windmill_Hills1.jpg), [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg), and [High Tide Ride](https://www.neoseeker.com/donkey-kong-country-tropical-freeze/walkthrough/4-2_High_Tide_Ride).

In follow-up phone checks the lower guide marker tracked the offscreen handcar. The points cue now says to roll to the switch after landing on the high track. At 320 the loss notice fits inside the cab and Jump stays in place as the cue changes. Touch and keyboard recovered from an intentional race loss for 850. The platform route checks exposed a late first jump that skipped the trestle save. Extended the fixed shelf to catch it and lengthened the third drum to allow about a quarter-second after the second Jump cue at full rolling speed. All 49 focused checks pass.

### December 20 Pacific · 16/20 handoff

All 804 Jest tests in 33 suites passed, including 49 Rattletrap checks. The final fixed-step sweep passed 2,418 trestle runs and 8,640 handcar runs across sampled rolling takeoffs. Fresh runs earned 1,000 and checkpoint runs earned 850. The independent browser retest also pressed Jump 217 ms after the second trestle cue on three screen sizes and completed all six fresh and checkpoint attempts.

The controlled Edge tour reached 16,000 across all six screen sizes with keyboard and emulated touch. Inspected the final gameplay captures at all six. Checkpoint reloads earned 850 at 390 and 1440 while preserving prior bests. Catalog, file play, a rejected rank and rank before submit on loopback passed. The live-clock keyboard route through 16 also reached 16,000.

All ten checked Cloudflare dev files matched the local build. The 390×844 emulated-touch run opened from Featured, upgraded a fourteen-stage journal, played 15–16 and reloaded the fourth reunion and 16,000. Inspected the hosted reunion frame. The production branch still serves the previous release. No public score posted.

Next build the Redline Summit approach and detached snow-chute roof. Four stages and the station ending remain. Keep FIRST PLAYABLE. December 26 is the first eligible Saturday. Human play, physical devices, listening, sustained performance and the independent shipping review remain open.

### December 21 Pacific · Redline Summit intent

Build 17 around the sprint beside the train and its low boarding bend, then 18 around steering the detached roof through the snow chute and jumping clear at the fork. Verify checkpoints, older journals and the phone-size route cues before updating the dev preview. Keep FIRST PLAYABLE until the final boiler-car and engine-braking stages and ending are complete.


### Redline Summit · 18/20 playable

Chase the Shadow runs beside the train's shadow across two snowy railway decks. The gap between them teaches the first cold-weather takeoff, the second deck saves the attempt, and the only low boarding bend leads through Frosty to the caboose. Snow-coated rails, a distant locomotive and a low-bend sign show the route.

Snow-Chute Roof starts with the approach and a saved crate. Jump to the detached roof, then steer it into the upper green chute with Right. The roof carries Pip, so Roll can be released while steering. Once the fork locks, release Right and jump from green toward Flurry and the train. A wrong turn, early leap or missed exit returns to the saved approach. The fork has separate contact and success feedback.

The fixed-step track checks covered 1,815 fresh and 165 checkpoint low-bend routes across moving train phases, and the roof logic lane exercised 10,080 full and checkpoint routes across boarding, a range of steer-start and exit timings, with and without Roll on the roof. The marked routes earned 1,000 and checkpoint runs 850. The focused suite includes wrong-turn, premature-jump, released-Roll, and older-journal checks. The last two stages and station ending remain. FIRST PLAYABLE stays visible.


### Summit comparisons

The independent still-frame reviewer compared eleven randomized pairs against Donkey Kong Country: Tropical Freeze using [Forest Folly](https://www.mariowiki.com/File:BigSnowflakes.jpg), [Blurry Flurry](https://www.mariowiki.com/File:Blurry_Flurry_DKCTF_7.jpg) and [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg). Rattletrap's green exit, toy and goal read clearly at phone sizes. Tropical Freeze led on material lighting, environmental depth, joinery and impact grounding. Recognizable styles limited blinding. Applied the review to the new levels: strengthened the locomotive shadow, connected the low-bend train wheels to rails, tinted the safe chute mint, raised the gated red lower branch into view, and added snow contact spray. The renewed comparison inspected four additional randomized pairs. The reviewer passed the train-support and fork-readability changes at 320, 390, 844 and 1440. Tropical Freeze still led overall on materials, depth, shadows and contact lighting. Independent live-clock touch emulation cleared both new stages at 320×568 and 390×844 with 70 ms jump, 150 ms steering and 160 ms final jump delays. The controls returned 18,000 on both screens. The review is visual and browser evidence.


### December 21 Pacific · 18/20 handoff

All 809 Jest tests across 33 suites passed, including all 54 Rattletrap checks. The controlled Edge tour earned 18,000 at all six required viewports with keyboard and emulated touch. It exercised both new 850-point checkpoint reloads at 390 and 1440, earlier replays, file play, clean console, horizontal overflow checks, catalog and loopback rank before submit. The art refresh was also exercised at each of the six exact sizes and representative final captures were inspected. The initial real-time catalog tour timed out in Junction while the larger verification jobs were running. After they completed, a catalog-only live-clock rerun passed the opening and all eighteen stages to 18,000 from visible cues.

Cloudflare dev matched all ten checked files. The hosted 390×844 touch check opened Featured, completed the first stage, upgraded a sixteen-stage journal, cleared the snowy approach and the roof, and reloaded at 18,000 with all four earlier reunions. No public score posted.

Next build 19, the boiler car false floor and vent-driven climbing platforms, then 20, all three engine switchbacks and brake pedals, and the station ending. Two stages and the finale remain. The first eligible release date is Saturday December 26 Pacific. Human play, physical devices, listening, sustained performance and independent shipping review remain open.

### December 22 Pacific · Summit finale intent

Complete 19 around the boiler car's false floor and vent-driven climb, then 20 around three engine switchbacks and brake pedals. Add the final passenger reunion and station ending, keep replay and earlier journals working, and verify the full twenty-stage route before updating dev.


### Redline Summit · 20/20 playable

Boiler backdraft introduces a metal false floor over the lower boiler deck. The player jumps, releases Roll and dives through the hatch. The lower deck saves after the hatch opens. A second takeoff into two moving steam vents rewards curled contacts and sends Pip through Cinder to the engine car. The boiler route requires the opened hatch and both contacts. The toy can be missed while completing the route.

Brake the engine alternates right, left and right across three ascending railway switchbacks. Landing on each brake in order removes a third of engine speed. The first brake checkpoints the run, with no free chain stamp. The visible brake plates change colour, speed lamps extinguish and the engine drive rods stop. All three landings are required before the station. Roll off the last deck for Conductor, or jump across the final toy for a finish without it. The station camper illustration disembarks the final four passengers according to their saved rescues and the ending reports the full tour home count. The map retains the five region portraits and all earlier replays.

The first-playable labels are now replaced by the twenty-stage campaign description on dev. The release gate and quality bars remain outstanding.

The original 809-test arcade baseline passed. The final course designer's fixed-step grid passed 12,192 cases, including independent 0–250 ms reaction delays, changing vent phases and both checkpoints. The physics reviewer passed 4,000 broad route cases and 4,000 independent finale delay cases, with fresh 1,000 and checkpoint 850. All 59 focused checks passed, including required contacts, optional toys, malformed and older journals, ordered brakes, engine slowdown, checkpoint markers and replay bests.

The independent critic compared eight randomized still-frame pairs against Donkey Kong Country: Tropical Freeze using [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg), [Forest Folly](https://www.mariowiki.com/File:BigSnowflakes.jpg) and [Blurry Flurry](https://www.mariowiki.com/File:Blurry_Flurry_DKCTF_7.jpg). Tropical Freeze led on all eight pairs for support detailing, material transitions, reflected lighting, grounded contact and environmental depth. Rattletrap's numbered brake targets, green takeoffs and reversal cues read on small screens. Recognizable styling limited blinding and stills do not evaluate sound or motion. The critic also inspected actual 320 and 390 browser captures and found the route and station ending card readable. Art follow-up strengthens the support, steam, plate signs and station grounding.


### December 22 Pacific · 20/20 handoff

The final integrated arcade suite passed 814 tests across all 33 suites, including all 59 Rattletrap Express checks. The local controlled Edge tour earned 20,000 at all six required sizes. It verified keyboard and emulated touch, both new 850-point checkpoint reloads at 390 and 1440, prior-stage replays, file play, loopback rank GET before POST and rejected rank behavior, horizontal overflow and app console checks. The separate live-clock keyboard tour from Featured earned 20,000 through the station from visible cues.

Inspected actual gameplay and station-ending screenshots at all six sizes. After the art changes, a 39-frame solver-state art sweep passed at all six sizes and representative final captures were opened; that sweep manually annotates its HUD and cues. The follow-up independent critic inspected four more randomized reference pairs and passed the scoped structural and route-readability revisions. Tropical Freeze still led overall on all four. The brake sign now faces the correct direction, connected bridge supports anchor the decks, boiler bays and pipes are varied and steam visibly supports the lifts. The station sign and campers' grounding were corrected.

Cloudflare dev matched all ten checked files from runtime commit 42eaa18. In a fresh 390×844 context, emulated touch opened Featured and completed the opener, loaded an eighteen-stage journal and completed both new stages for 20,000. All five portraits persisted after reload. A separate journal variant with Conductor missed displayed 19 of 20 toys and 19,750. The hosted station-ending frame was inspected. No public scores posted.

The full twenty-stage campaign is now playable on dev. A subsequent hosted live-clock touch run completed 19 and 20 at 320×568 and 390×844 from an eighteen-stage journal with 110–120 ms reaction delays on the visible cues. Both earned 20,000 and showed the station ending. The next run should broaden real-time touch timing and seek listening/performance evidence, then polish the most visible material/contact and staging deficits under independent comparisons. Human first-play, physical devices, listening, sustained performance and independent shipping review remain open. December 26 Pacific is the first eligible release Saturday, and the production branch still serves the previous release.

### December 23 Pacific · campaign polish intent

Check how the complete campaign runs in the browser. Improve the material and contact cues that explain where to land, with attention to the Summit train and brake platforms. Compare the result at phone and desktop sizes. Keep the full campaign and December 26 release gate intact.

### Redline Summit · rail materials and contact feedback

The snow deck now has layered steel faces and localized pier shadows. The lower train follows the grade on two visible rails, with warmer windows, axle shadows and linked drive rods. At the brake switchbacks, the larger steel gussets meet the pier caps. The reflective landing faces, painted brake numbers and directional signs stay distinct as the brakes change from amber to mint.

Pip throws low powder while rolling on the snowy rails. A pedal hit now draws a brief, shallow amber skid and directional sparks at the solver contact point. The simultaneous hard landing on that pedal uses the same effect. Reduced-motion mode suppresses the particles.

The baseline arcade suite passed 814 tests, and the inherited campaign cleared all six controlled Edge viewports. Live-clock emulated touch cleared the final two stages for 20,000 at 320×568, 390×844 and 844×390 with 180 ms waits after the cues. The new art cleared targeted stages 17 and 20 at 320×568, 390×844 and 1440×900 with no app errors or horizontal overflow. The independent critic passed the scoped material improvements and readability. Donkey Kong Country: Tropical Freeze still led in the broader comparison for occlusion, staging and material detail. The final integrated browser, timing and hosted checks are underway.

### December 23 Pacific · Summit polish handoff

The final integrated arcade suite passed 814 tests across 33 suites, including 59 Rattletrap checks. The full controlled Edge campaign reached 20,000 at 320×568, 390×844, 844×390, 768×1024, 1440×900 and 3840×2160. The tour exercised checkpoints, earlier replays, disk play, loopback rank before submit, keyboard and emulated touch, and checked for app console errors and overflow. Refreshed the Summit captures at all six exact sizes and inspected the updated stages and hosted station. The live-clock touch recheck also cleared the final two stages for 20,000 at 320×568, 390×844 and 844×390 with 180 ms waits after each visible cue.

The final independent material review passed the localized support and rail contact revisions at 320, 390 and 1440. The reviewer preferred Tropical Freeze in all six final reference pairs for material detail, environmental depth, occlusion and reflected light ([Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg), [Forest Folly](https://www.mariowiki.com/File:BigSnowflakes.jpg)). Three matched 390×844 normal/reduced-motion still pairs showed the snow powder, cold landing chips and short brake sparks disappear in reduced motion while the takeoff arrows, braking confirmation and direction cues stay readable. Canvas instrumentation verified one brake flash, eight sparks and suppression of the duplicate landing burst. Still frames establish contact readability and visual parity across motion settings.

A local headless Edge frame sample measured fifteen seconds at the opening of stage 20 after warming for 1.5 seconds. At 390×844, DPR 3 and 4× emulated CPU slowdown, the baseline delivered 876 callbacks with 12 gaps above 25 ms (callback p95 9.4 ms); the updated art delivered 900 with zero (p95 7.1 ms). At 1440×900 the updated sample delivered 899 callbacks with a 2.2 ms callback p95, and at 3840×2160 it delivered 900 with 1.5 ms p95. The updated frame-gap p95 was 16.8 ms with zero gaps above 25 ms at all three sizes. These runs used a stationary rider with the live scene rendering. They sampled the desktop host under varying concurrent load and do not establish a comparative speedup, physical mobile performance or moving-route frame pacing.

Cloudflare dev matched all ten checked files from runtime commit 39fd5f1. A fresh 390×844 touch context opened the Featured game, cleared the opener, upgraded an eighteen-stage journal, cleared the finale to 20,000 and retained the five reunions after reload. The optional toy variant showed 19 of 20 toys and 19,750. No public leaderboard writes occurred.

December 26 Pacific remains the first eligible Saturday. The whole twenty-stage scope remains on dev. Next prioritize real-time touch through more of the campaign, sustained moving-route and physical-device evidence, first-time player feedback, listening and outstanding independent shipping review. Continue improving broader material and lighting depth within the remaining polish time.

The separate final live-clock keyboard tour also opened from Featured, completed the full campaign using the visible cues and reached 20,000 at the station ending.

### December 24 Pacific · final pre-release polish intent

Preserve the twenty authored stages. Review the sound cues and broaden live-clock touch and moving-route frame pacing evidence. Improve the visual material and depth deficiencies in the earlier regions, then verify all six required viewports. December 26 remains the first release-eligible Saturday.

### Sound feedback and momentum pulse

The dry oscillator-only contact cues now layer short filtered material sounds with their pitch signals. The train rhythm follows speed and ground contact, giving airborne moves more sonic space. Toy, checkpoint, retry and station signals are distinct. The sound toggle cancels scheduled voices, ramps the bus down and starts a fresh pulse on re-enable.

The baseline arcade suite passed 814 of 814. The independent audio review inspected the actual 48 kHz offline renders and compared the before/after PCM spectra and levels. The revised impact reel, opening and Summit samples peaked at 0.3197, 0.2395 and 0.3248 respectively, with no samples above 0.95. Overall RMS was similar or lower than before. The wall, crate and floor cues gained differentiated higher-frequency transients. Live Edge AudioContext instrumentation measured exact zero RMS in muted windows even when notes and rhythm were called, no new source starts while muted, and resumed signal in the same context when enabled again. Offline renders also showed silence during mute and signal after re-enable. The independent critic passed the scoped signal and material distinction check. Its attempted playback did not expose audio for listening, so human or model listening and a broader reference-quality audio assessment remain open.

### Pickaxe Mesa · terrain and mine material pass

The quarry backdrop now uses layered sediment, with thinner atmosphere-muted distant silhouettes and darker near cuts. The playable banks have exposed strata and contact shadows. Cable collars meet their decks, the mine rail has metal fasteners and shaded wood joints, and the shaft transitions from warm lamp light through cool stone to sunlight. The route strips, rider silhouette and support positions stay legible.

The specialist captured identical solver positions with real controlled browser input through stages 05 and 08 at 320×568, 390×844 and 1440×900. Both stages completed for their full score at each size. The independent critic inspected six randomized baseline pairs, six randomized final pairs and nine matched before/after pairs, using [Mountain Mania](https://www.mariowiki.com/File:Mountain_Mania1.jpg), [Rambi](https://www.mariowiki.com/File:DKCTF_Switch_Funky_riding_Rambi.png), [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg) and [the giant saw](https://www.mariowiki.com/File:Sawmill_Thrill_DKCTF_giant_saw.jpg) from Donkey Kong Country: Tropical Freeze. The final review passed the scoped terrain, connection, lighting and small-screen readability changes. Tropical Freeze still led all six pairs overall for composition, microtexture, bounce light and dimensional occlusion. Recognizable art styles limited blinding.

The initial real-time emulated multi-touch route sampled 80 ms waits after cues at 390×844, including Special delivery's visible approach, four jumps and a mail-sack walk recovery. It reached 18,000 before the test harness tried to release an already released touch on the snow roof. The harness was corrected and the integrated campaign rerun is underway.

### December 24 Pacific · integrated polish handoff

Runtime commit 0621586 is on dev. The final full arcade suite passed all 814 tests across 33 suites, including the 59 focused Rattletrap tests. The controlled Edge campaign reached 20,000 with keyboard or emulated touch at 320×568, 390×844, 844×390, 768×1024, 1440×900 and 3840×2160. It exercised saved checkpoints, prior replays, disk play, local rank before submit and rejection, and passed the console and horizontal-overflow checks. Inspected refreshed quarry and washout gameplay frames at all six sizes, as well as the hosted station and final live-touch ending.

The independent local live-clock route with sound enabled at 390×844 and DPR 3 used actual CDP multi-touch down/up events. All twenty stages cleared for 20,000, including four carriage jumps and the mail-sack walk recovery in 02, before the older two-stage journal test and remaining campaign. The harness waited 80 ms after selected visible action cues, with actual input timing also including browser polling and touch dispatch latency. It corrected the earlier redundant Roll-release call in stage 18, which had interrupted the test rather than the game. App console and page-error checks and horizontal overflow passed.

During that sound-enabled run, the headless Edge instrument captured 2,069 consecutive moving simulation-frame gaps across all twenty stages, with the rider above 50 world pixels per second or airborne. Gap p95 was 18.1 ms, four gaps exceeded 25 ms and callback duration p95 was 1.5 ms. This sample used the desktop host at 390×844, DPR 3 and no artificial CPU slowdown, with the six-size test still running at the start. These are sampled moving-route timings under those conditions. Physical-device performance and human play remain open.

Cloudflare dev matched the exact ten checked files. A hosted controlled 390×844 touch run opened Featured, upgraded an older journal and replayed Heights to 12,000. A separate hosted finale run completed stages 19 and 20 for 20,000, retained all five portraits after reload and displayed the partial reunion when a toy was missed. No public scores posted.

The scoped environment and audio checks passed, while Tropical Freeze retains the broader visual lead. Subjective listening, human first play, actual phones and the independent overall shipping review remain open. Continue pre-release checks on the next run, with December 26 Pacific as the first release-eligible Saturday. The twenty-stage scope is complete on dev. No production promotion or completion marker today.

### December 25 Pacific · final polish before release

The twenty-stage campaign is ready for its final pre-release checks. Improve the early-region environmental layering and Pip's contact and movement presentation, then review representative before/after browser frames and independent reference comparisons. Repeat the six-size campaign, verify that saved progress and controls still work, and record the quality debt ahead of the December 26 Pacific release gate.

### Rider contact and material

Pip's shell now rotates under a stationary warm key light, with distinct plate edges, muzzle and paws. Uncurling at speed has a planted front foot and short surface-attached streaks. Ground shadows follow the solver's moving and sloped supports. Roof dust stays low and is suppressed with reduced motion, while the pose and action cues remain visible.

The 59 focused tests and renderer syntax and diff checks passed. The specialist drove matched controlled Edge routes through 01–03 at 390×844 emulated touch and 1440×900 keyboard for 3,000 points each, with thirteen matched frames per viewport and no console warnings, errors or overflow. The reduced-motion 390×844 touch route also scored 3,000. The independent rider reviewer passed the scoped contact and shading changes in twelve matched full/crop frames and six randomized reference comparisons. Donkey Kong Country: Tropical Freeze still led all six for form detail, illumination and expressive action posing. The new shading remains subtle at phone size.

### Rustbucket Junction · railway grounding

Junction now has sloped geological bands that follow the terrain, faceted near cliffs and a muted distant mesa layer. Rim-lit roof and enamel-carriage materials, shaded station planks/windows, trestle joinery and moving wheel-contact rails connect structures to the landscape. The visual changes stay in the existing route geometry. Decorative wheel rails are thin and muted beneath the coaches, while the gold playable lip and numbered props retain their emphasis.

The 59 focused tests and art syntax and diff checks passed. Controlled browser routes before and after completed all four Junction stages for 4,000 at 320×568 and 390×844 CDP touch and 1440×900 keyboard, with clean console and overflow checks. The independent environment reviewer inspected eight matched before/after boards and further rail/spring matches at phone and desktop sizes. It passed the scope for geological layering, structural detail, wheel grounding and cue readability. Tropical Freeze led all six randomized final reference pairs for dimensional occlusion, material depth and authored composition. Both specialist comparisons used [Mountain Mania](https://www.mariowiki.com/File:Mountain_Mania1.jpg), [Rambi](https://www.mariowiki.com/File:DKCTF_Switch_Funky_riding_Rambi.png), [Sawmill Thrill](https://www.mariowiki.com/File:Sawmill_Thrill2.jpg) and [the giant saw](https://www.mariowiki.com/File:DKCTF_giant_saw.jpg). Familiar styles limit blinding. Still frames establish visual comparisons, and the full integrated campaign sweep is underway.

### December 25 Pacific · integrated pre-release handoff

Runtime commit 5f21708 is on dev. Both the baseline and final arcade suites passed 814 tests across 33 suites, with 59 focused Rattletrap tests. The final controlled Edge tour reached 20,000 at all six required sizes (320×568, 390×844, 844×390, 768×1024, 1440×900, 3840×2160); checkpoint recovery, earlier replay, file play, loopback rank before submit, console and horizontal overflow checks passed. Actual route and ending captures were inspected, and dimensions confirmed at all six sizes. Both scoped critic reviews pass; Tropical Freeze led all twelve final comparisons overall. Remaining visual debt includes material microtexture, cast shadows and bounce light, composition, and more expressive motion.

Cloudflare dev matched all ten checked files. The initial hosted controlled harness attempted to advance before its first requestAnimationFrame callback existed. After adding a readiness check in the scratch harness, a 390×844 touch run opened Featured, upgraded an eighteen-stage journal, finished both finale stages for 20,000, retained all five reunions after reload and displayed the partial 19,750 ending. Inspected the hosted ending. No public score posted.

An additional live-clock 320×568 DPR 3 test with a programmed 80 ms delay and 2× emulated CPU slowdown, concurrent with other specialist browser checks, passed the Junction route to 4,000 before timing out awaiting a later completion. No app console error occurred. The same final build's controlled six-size run passed the entire route. An isolated live-clock 320 retest without CPU throttling is underway. Subjective listening is still open because the attempted direct WAV playback returned no audio input to the model; objective sound evidence from December 24 remains valid. Human play, physical-device performance and independent overall shipping review remain open.

All twenty authored stages and the ending are implemented. This was Friday Pacific, so the production branch remains at its prior release. The next run is the first eligible Saturday, December 26 Pacific: run the release-specific suite and visual blocker checks, resolve any glaring gameplay or touch issue, record remaining critic debt honestly and promote dev to main if clear.

The isolated 320×568 DPR 3 live-clock retest completed all twenty stages for 20,000 with sound enabled and the programmed 80 ms cue waits. It exercised actual emulated multi-touch, the mail-sack walk recovery, and the older journal. Inspected the final station frame; no app console errors or overflow. The moving-frame probe recorded 2,177 consecutive gaps across all twenty stages, p95 gap 16.8 ms, four gaps above 25 ms and p95 callback duration 2.1 ms on the desktop host without artificial CPU slowdown. This supplies a second small-screen live-clock route; the concurrent throttled timeout remains a stress-test limitation and physical-phone performance remains unverified.

### December 26 Pacific · Rattletrap studio branch

This local branch starts from the active Rattletrap campaign at 9c81d85 and includes the later dev work through 687c666. The playable code is at 8691c29. No changes were pushed or published. Production, the scheduled release and live leaderboards were left alone.

Each stage now has a high route with three tickets and a single wing jump. Finish with a full set to stamp the route, earn one enamel pin per region, then Golden Pip. Rescue scoring still works on both routes. The passenger book offers missing-toy and missing-stamp replays, a personal ghost, Nonstop ride and 50%, 75% or full speed. Pausing, holding Roll across transitions, steering with another finger and using Space after a menu click have dedicated regression checks.

The new art includes twenty different landscapes, a copper armadillo with twelve poses, moving machinery, illuminated trains, a custom title and travel-poster controls. The reunions use the rescued toys from the journal. The initial scene and route thumbnails share two small sheets assembled from the paintings. Eight original ImageGen studies and all prompts are in [the art guide](../docs/rattletrap/PROMPTS.md).

The [design and test notes](../docs/rattletrap/PLAYTEST.md) cover research, earlier misses, adjustments, timing windows and the remaining limits. Screen-by-screen play with the clock stopped between choices yielded [a 13,604-tick keyboard run](../docs/rattletrap/INPUTS.txt) with all 60 tickets, all 20 toys and no falls. The first-attempt sweep earned full scores in 2,560 cases on each route at eight fixed response delays through 250 ms. The choices still mattered at 300 ms. The separate boiler sweep passed 14,336 cases.

The final six-size controlled Edge tour reached 20,000. On the display clock, the ticket route at 117 ms and the offline ordinary route at 81 ms with a 2× CPU slowdown both reached 20,000 at 320 × 568, DPR 3, with sound on. Caching the elliptical reflection removed a repeatable delay when the first boiler piston entered view. Occasional hitches remain at the start and on the first reunion. No real phone was tested.

The local validation covered all 849 tests across 33 suites, including 94 Rattletrap tests. I ran the focused suite again from the extracted package and compared its regenerated standalone file with the original. Both Edge editions passed keyboard and touch tours, partial rescue, ghost, slower speed, pause, Nonstop and reload. The Firefox 150.0.3 standalone tour also reached the station and restored the full collection on reload. The art book passed 152 view and interaction checks at each of five sizes. Human play, device tests and overall production review remain open.

The separate 1440 × 900 playthrough uses the keyboard log in a fixed-clock browser with the game’s own sound graph. Verified all 20 chapter times, decoded the 156.53-second export, viewed all 20 stages and five reunions and listened to the opening, middle and closing excerpts. The offline edition keeps scores local. The arcade version retains the explicit score posting flow.

### December 29 Pacific · Roundhouse and summit

Pip, the curling roller and the locomotive have animated Blender rigs, with a Roundhouse at the station to examine the models. The [workshop](../docs/art/README.md#rattletrap-express) includes commands for regenerating the moving poses and turntables. The live 3D view runs over HTTP. For the offline player the game uses the rendered frames, including separate close-ups. Pip now waves at the station. All twenty regions of the ride have additional moving scenery and lighting.

Stages now offers **Cues by Pip**. The nearby signs use the same decision as the controls, including when to let go. A Space press after a mouse or touch menu choice goes straight to Jump. Keyboard navigation still activates a focused button. Landing shadows follow the actual surfaces, including moving trains, collapsing hatches and disappearing floors. The summit roof sits on the playable landing line.

The focused suite passed all 97 tests. The controlled Chromium tour finished at all six sizes from 320 × 568 to 3840 × 2160. Keyboard and touch checks covered Nonstop, recovering a missed toy and reloading the journal. The display-clock test from the catalog finished at 20,000 after the save upgrade. The 47,372,097-byte single-file build earned all 60 tickets and 20,000 on a separate display-clock tour at 320 × 568 and DPR 3, using programmed 118 ms cue waits. Its 95th percentile frame interval was at most 16.8 ms per stage, with an occasional hitch up to 183.3 ms in the final stage. These are scripted desktop tests with mobile emulation. Physical phones, hardware GPU timing and unaided human play remain untested. The checks used local scores and simulated services.

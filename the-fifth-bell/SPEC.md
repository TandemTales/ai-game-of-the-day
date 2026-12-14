# The Fifth Bell · design and module contract

On December 14, 2026 Pacific the user replied “2” to the December 13 slate. Keep the selected five-theatre, twenty-investigation scope. The first playable is the opening of The Penny Tent. Keep the development notice visible until the full campaign exists.

## The mystery

Four bells cue the curtain. A fifth rings, lead actor Vale disappears mid-bow and two towns insist they hosted the company that night. As the understudy you carry the company's folding paper theatre backwards along the tour. Prove what happened by playing a scene that could actually have produced the testimony. The missing names in the programme belong to a second, uncredited company. The final scene must explain the lead's departure, the extra cue and who earned a bow.

## Full-game acceptance checklist

| Theatre | Four linked investigations |
| --- | --- |
| The Penny Tent | 01 Rebuild the seating from torn admission stubs. 02 Find the seat where a painted tree hides a costume swap. 03 Use muddy hems and the stage steps to identify the wearer who came from outside. 04 Restage the bow to prove two witnesses saw different people in the same coat. |
| Brasswell Music Hall | 05 Set the drummer's tempo from a punched roll. 06 Locate the door whose closing sound was swallowed by applause. 07 Trace a bell through a speaking tube to the wrong balcony. 08 Separate the live fourth bell from a delayed echo using the drummer's silent bar. |
| The Turning House | 09 Align scuffs on a revolving set with marks in the wings. 10 Track a trunk across a half-turn without crossing the lit floor. 11 Match a reflected exit to a real doorway from the box seats. 12 Show how the lead reached the street while a silhouette remained at the window. |
| Twin Pier Pavilions | 13 Synchronize two playbills using one passing steamer. 14 Rule out a crossing by walking the jetty between cues. 15 Trace a borrowed costume from a repair ticket and a reversed cuff. 16 Stage both finales side by side to identify the second troupe and the role both casts shared. |
| The Empty Royal | 17 Restore a missing credit from the two casts' marked scores. 18 Reconstruct the fifth bell's physical source while the orchestra is silent. 19 Follow its cue through a scene change to locate the lead's hidden rehearsal room. 20 Present a continuous reconstruction to the company, proving who called the extra bow, how it worked and whose work the tour concealed. |

- [ ] Investigate dressing rooms and collect persistent interviews and independently sourced objects. Pin a claim to a seat and a beat. Stage figures, flats and timed changes. Review contradicted evidence at the first failing beat.
- [ ] Sight, sound, position, travel time and provenance use independent constraints. Accept physically consistent alternatives. Test all solutions on small discrete spaces and representative paths on larger scenes.
- [ ] Learn to trace sound in Brasswell and unlock linked miniatures at the Piers. Bring both tools back to earlier venues for optional crew accounts. Include their credits in the final programme.
- [ ] Save and resume the active miniature, cue, witness notes, solved cases, tools, corroboration and best proofs. Each case awards 600 for proof, 250 for an independent optional account and 150 within the posted prop limit. Sum best individual proofs, never combine bonuses across attempts. Maximum 20,000. Retry and hints are free.
- [ ] Resolve the disappearance in both endings. With the recovered credits, stage the joint bow. Otherwise read out the supported names. Reopening a venue preserves best scores and can earn the other curtain call.

## Opening model and proof

The same stage doubles as the evidence. Iris, Oren and Kit occupy numbered seats from audience left to right. Seat selection changes the alignment between a foreground painted tree and the two stand-ins in the back plane. A torn stub and a sighting on the entrance constrain the seating. A ticket punch independently records the order of the other two witnesses. Swap occupants while keeping each name unique. Lock the proven seats for the next investigation.

At each of four beats the two players follow marked paths. The blue coat begins on the left and ends on the right. A handoff can occur at either middle beat. The tree must conceal both players at the handoff from Iris while Kit sees both and Iris can still identify the coat at the beginning and end. A wardrobe record constrains the handoff to the walk between entrance and bow. The closer tree moves against the players as the viewer moves. Use one calculation for the drawn flat, visibility captions and proof. The control showing marks behind scenery is an extra rehearsal prop. A separate, optional crew statement can be corroborated from another seat. No optional task blocks progression.

## Ownership and interfaces

Classic scripts share window.Bell in the following order. Each specialist owns one file. Cross-file changes go to the lead.

| File | Owner | Contract |
| --- | --- | --- |
| index.html | Lead | Semantic stage, controls, text alternatives, links and script order |
| assets/js/logic.js | Rules | Authored cases, state normalization, projection, proof checks, score and bests. Deterministic and independent of the DOM |
| assets/js/stage.js | Theatre art | Draw the projected paper stage and effects from a frame. Never decide a proof |
| assets/js/audio.js | Sound | User-initiated synthesized cue tones, mute and lifecycle |
| assets/js/game.js | Lead | Input, timeline, persistence, navigation, API and feedback |
| assets/css/game.css | Interface | Responsive theatre and notebook, keyboard focus, reduced motion and touch targets |
| ../__tests__/the-fifth-bell.test.js | Lead | VM proof, recovery, progression and mastery tests |
| ../tools/fifth-bell-smoke.cjs | Lead | Local browser investigations and captured states |

No remote assets or dependencies. The entire play path must run from disk. GET /api/leaderboard/rank?gameId=the-fifth-bell&score=N before an explicitly requested matching POST to /api/leaderboard/submit. Disk play needs no API. Keep Back to Arcade pointing to ../index.html. Store the journal locally when available and permit in-memory play if storage fails.

## Presentation and delivery

Layer the model like a travelling toy theatre, with pleated velvet, cut gold trim, suspended painted flats, articulated figures, bright dust and warm footlights. Use distinctive costume shapes and text alongside color. Sound cues use bells, footsteps and felt hammers with visible beat captions. Touch and mouse select seats, occupants, scenery and cues. Provide a scrubber, step controls, keyboard focus, Enter, Space and arrows. Design for 320-pixel width through 4K.

Days 1–2 establish the Tent's first two proofs and alternative handoffs. Days 3–5 complete the Tent and Hall with notebook and sound tracing. Days 6–8 build Turning House and Piers with actual rotation, reflection and simultaneous evidence. Days 9–10 finish the Royal and both endings. Use remaining days to test every route, alternatives, mobile readability and sound, and seek independent solves and comparisons. Never cut a venue to meet the clock.

## Distinctness from existing games

| Arcade loop († unlisted) | New decision |
| --- | --- |
| aurora-tower-defense · elemental tower defense | Check a sightline from the audience |
| bastion-builder · defensive formation strategy | Test who could hear a cue |
| bayou-brawlers † · scrolling beat-em-up | Trace a disguise between actors |
| core-crisis · survival shooter | Rule out impossible travel |
| crimson-descent † · precision lander | Establish where someone stood from an alibi |
| emberfall-gauntlet · arena action | Compare two casts' accounts |
| gearwell · falling blocks | Arrange props to test a claim |
| ironwake · mech demolition campaign | Recover a disputed credit |
| lumen-pinnacle † · pinball | Identify an echo by its delay |
| midnight-menagerie † · deck-building roguelike | Carry testimony across venues |
| neon-brick-breaker · paddle arcade | Match a reflection to a real doorway |
| nova-striker · scrolling shoot ’em up | Follow a costume through the wings |
| paradox-vault · time-loop stealth | Test conflicting accounts using a model and witness viewpoints |
| prism-warden · mirror-shield adventure | Establish what a reflection hid from one seat |
| pulse-loom · lane rhythm | Scrub a score to find a missing sound |
| signalbreak · squad tactics | Prove a sequence by restaging it |
| stormhook · grapple platforming | Trace a moving set from marks on the floor |
| tidelock † · territory capture, on hold | Use two clues to overturn a claim |
| turntide-links · adventure golf | Reconstruct a vanished performance |
| zephyr-circuit · kart racing | Synchronize two performances with a shared event |

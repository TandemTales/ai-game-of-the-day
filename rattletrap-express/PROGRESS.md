# Rattletrap Express · development log

## December 14, 2026 Pacific · selection and intent

The user explicitly chose #1 on the replacement platformer slate. Begin the full design contract, then make the first descent immediately playable. Prioritize the feel of rolling down the hill, smashing through the station and catching the moving caboose. Add a safe recovery, a toy, a three-impact route, score, resume, desktop and phone controls. Feature the game on dev only after verifying the playable. The first eligible release Saturday is December 26 Pacific.

- [ ] Rustbucket Junction 01–04 · station, baggage gaps, hayloft dive, drum ascent
- [ ] Pickaxe Mesa 05–08 · wall bank, ore chase, mine skips, bucket escape
- [ ] Honeycomb Heights 09–12 · sticky walls, wax, beetles, falling hive
- [ ] Highwire Pass 13–16 · hooks, wind, broken trestle, handcar race
- [ ] Redline Summit 17–20 · boarding, roof, vents, three brakes and station reunion
- [ ] Twenty optional toys and three-impact chains, wall kicks, sticky rebounds, return routes, persistent bests and finale
- [ ] Whole tour verification, independent reviews, first-time human play, device, performance and listening checks

Build in that order and leave the first playable notice up until the full scope exists. No discipline has a critic verdict yet.

### Contract and first two stage routes

Wrote the full SPEC and testing plan before starting the runtime. Tracks and deterministic rules cover the station roll, lower recovery, moving cars, toy collection, chain, checkpoint and mail-sack brake. Eight focused tests pass, including two 1,000-point routes and both checkpoint starts. The rules are ready for the interactive build. Verify readability and touch timing in a real browser before rotating Featured.

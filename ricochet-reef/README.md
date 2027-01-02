# Ricochet Reef

[Play](https://botbuiltarcade.com/ricochet-reef/) · [Leaderboard](https://botbuiltarcade.com/leaderboard.html?gameId=ricochet-reef)

Fizz is a pufferfish with one burst per shot. Pick a bank shot through the school, then decide whether to puff early or let the wave fire where Fizz stops. Free all the fish and defeat King Ink when he appears. Each of the three regions has five reefs, its own scenery and a musical theme.

## Controls

- **Mouse or touch** — Aim toward a point in the water, hold to see the path, then release to launch. Tap the pool during the shot to puff immediately. Release outside the pool to cancel.
- **Keyboard** — Turn with Left or Right, or A and D. Hold Shift for fine aim. Space or Enter launches and puffs with the pool focused. R retries, P pauses and M toggles sound.
- **On-screen buttons** — Tap or hold the arrows and use Launch and Puff. Slow motion gives more time to choose a burst. Reduced effects is available under Pause and starts on if the browser requests reduced motion.
- **Reef map** — Revisit unlocked reefs to improve your best results. Finishing a reef saves progress to this browser if storage is available.

## What earns a score

The multiplier starts at ×1 on every shot. Hitting something that earns points or banking off a wall, shell or whirlpool raises the next multiplier by one step, up to ×6. Fresh shells give extra distance. A direct hit on an urchin stops the shot and costs the remaining burst. A well-timed puff clears the urchin instead.

| Event | Base points |
| --- | ---: |
| Pearl | 25 |
| Bomb, cracked ice or cleared urchin | 50 |
| Hit on King Ink | 150 |
| Fish rescued | 200 |
| Starfish | 300 |
| Unused shot after clearing a reef | 300 flat |

The posted score is the sum of the best successful score on each reef. Repeated attempts can improve a result but cannot add a reef twice. Each new best checks the arcade's top 20 through the shared score form. The player chooses whether to publish a name and score. Skipping, being offline or finishing below the cutoff never blocks the next reef.

## Research and design decisions

The research informed specific design choices. The observations below distinguish the studies' findings from the choices made for this game.

1. **Give players control over an outcome they can see.** Research across four studies associated perceived competence and autonomy with enjoyment. [Ryan, Rigby and Przybylski, 2006](https://selfdeterminationtheory.org/wp-content/uploads/2020/10/2006_RyanRigbyPrzybylski_MandE.pdf) Fizz has fixed shot power, a deterministic path preview and a separate burst. The interesting choice is where to spend the burst. The guide uses the same simulation as the player.
2. **Teach a single action through play.** A study of more than 45,000 players found the benefit of tutorials varied with game complexity. [Andersen et al., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/) The first shot lines up three rescues. The next reef puts a cluster just off the centerline to reward a puff. A longer guide stays available on demand.
3. **Tie feedback to the result.** An experiment with 1,699 participants found stronger motivational effects when feedback depended on success. Amplification alone could interfere with agency. [Kao et al., CHI 2024](https://nickballou.com/publication/2024-kao-et-al-juicy/) Each pickup has a visible value. Its pitch tracks the multiplier, a saved fish swims out, and the strongest effects belong to bursts and clears. There is no screen shake. The burst radius doubles as a range indicator.
4. **Make optional goals support the main action.** Large-scale tests found that distracting optional objectives could harm retention. [Andersen et al., FDG 2011](https://grail.cs.washington.edu/projects/game-abtesting/fdg2011/) Every starfish is earned with the same shot and burst as the rescue. Stars never gate progress, and the shot bonus rewards efficient rescues.
5. **Build an arc around one mechanic at a time.** Itay Keren describes teaching through progressively focused playable challenges. [Teaching by Design, GDC](https://gdcvault.com/play/1024187/Teaching-by-Design-Tips-for) Sunbeam Shoals introduces banks, bursts and urchins. Galleon Grove adds bombs and paired swirls. Midnight Crown combines them with two-hit ice. Every fifth reef tests these skills against the king.
6. **Separate input speed from aiming skill.** The Xbox accessibility guidance recommends alternatives to analog inputs and consistent navigation across input methods. [XAG 107](https://learn.microsoft.com/en-za/gaming/accessibility/xbox-accessibility-guidelines/107), [XAG 112](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-112-ui-navigation) Buttons and keyboard aiming share the same physics as pointer play. Slowing the clock never changes the shot budget, scoring or path.
7. **Let players choose the difficulty of a goal.** In a 90-person experiment, prior gaming experience influenced difficulty preferences. [An investigation of the effects of game difficulty on player enjoyment, 2013](https://doi.org/10.1016/j.entcom.2012.09.001) The game offers unlimited retries, optional slow motion and tougher high-score routes. These choices are available to everyone.

## Tuning and verification

A simulated player aimed at a randomly selected remaining rescue or boss with up to about 2.7° of error, leaving each burst until the shot ended. In batches of 200 attempts per reef, adding a spare shot on Spring Shells raised this policy's clear rate from about 40% to 75%. Hull Breach moved from about 23% to 55%. A separate trial showed that playing into danger gave only about 0.12 seconds to burst. Time now slows briefly while an urchin is in range on a collision course.

A deterministic test covers a complete starfish route on all 15 reefs. It also compares 32 aim previews per reef with the actual paths' endpoints. A browser run with a controlled animation clock collected all 15 stars for 134,250 points. Higher scores may be possible. Simulations measure reachability and sensitivity to error. Human playtesting is still needed to assess enjoyment.

## Running the checks

From the repository root, run the following commands with Node 24 and the project's Jest dependency. The browser test also needs Playwright plus Chromium. The optional `CHROMIUM` environment variable selects a local executable.

```sh
node node_modules/jest/bin/jest.js --runInBand --roots __tests__ ricochet-reef --runTestsByPath __tests__/ricochet-reef.test.js
node tools/ricochet-reef-smoke.cjs
```

The browser test uses the actual rank, submit and list handlers with a temporary in-memory SQLite adapter. It exercises name validation, tied ranks, highlighted entries, Play Again navigation, keyboard and touch input, saved progress, nonqualifying ranks and offline play without publishing any test scores.

## Artwork and music

The game uses 2D Canvas and local WebP artwork generated with the built-in ImageGen tool. Sound generated the three instrumental themes and effects. The pufferfish communicates through expressions and action cues. The included Outfit typeface loads from the arcade's existing licensed font bundle. [Asset paths and generation prompts](ASSETS.md)

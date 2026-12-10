-- D1 migrations run atomically. On a new database the source table is empty.
-- Both historical schemas have game_id and stars. Older ones also stored IPs.
CREATE TABLE IF NOT EXISTS ratings (game_id TEXT, stars INTEGER);
CREATE TABLE rating_totals (
  game_id TEXT PRIMARY KEY NOT NULL,
  votes INTEGER NOT NULL CHECK (votes > 0),
  star_sum INTEGER NOT NULL CHECK (star_sum BETWEEN votes AND 5 * votes)
);
INSERT INTO rating_totals (game_id, votes, star_sum)
SELECT game_id, COUNT(*), SUM(stars) FROM ratings
WHERE stars IN (1, 2, 3, 4, 5)
  AND game_id IN (
    'aurora-tower-defense',
    'bastion-builder',
    'bayou-brawlers',
    'core-crisis',
    'crimson-descent',
    'emberfall-gauntlet',
    'gearwell',
    'ironwake',
    'lumen-pinnacle',
    'midnight-menagerie',
    'neon-brick-breaker',
    'nova-striker',
    'paradox-vault',
    'prism-warden',
    'pulse-loom',
    'signalbreak',
    'stormhook',
    'tidelock',
    'turntide-links',
    'zephyr-circuit',
    'signalbreak-campaign'
  )
GROUP BY game_id;
DROP TABLE ratings;

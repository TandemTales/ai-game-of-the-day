import { games } from '../../../server/games';

type PagesFunction = any;

async function ensureTable(env: any) {
  // Create table and basic index if they don't exist
  await env.DB
    .prepare(`CREATE TABLE IF NOT EXISTS leaderboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );`)
    .run();

  await env.DB
    .prepare(`CREATE INDEX IF NOT EXISTS idx_leaderboard_game ON leaderboard (game_id);`)
    .run();
}

export const onRequestPost: PagesFunction = async ({ request, env }) => {
  try {
    if (!env.DB) {
      return new Response("Database not configured", { status: 500 });
    }

    const body = await request.json().catch(() => null);
    const rawGameId = body?.gameId;
    const rawName = body?.name;
    const rawScore = body?.score;

    const gameId = typeof rawGameId === 'string' ? rawGameId.trim() : '';
    let name = typeof rawName === 'string' ? rawName.trim() : '';
    const score = Number.parseInt(String(rawScore), 10);

    if (!games.has(gameId) || !Number.isSafeInteger(score) || score < 0) {
      return new Response("Bad request", { status: 400 });
    }

    // Sanitize and limit name length
    name = name.replace(/[^\w \-'.!]/g, '');
    name = name.slice(0, 20).trim();
    if (!name) return new Response('Nickname required', { status: 400 });

    await ensureTable(env);
    const createdAt = Date.now(); // server-side timestamp; older beats newer on ties

    const [rankResult] = await env.DB.batch([
      env.DB.prepare(
        'SELECT COUNT(*) + 1 AS rank FROM leaderboard WHERE game_id = ? AND (score > ? OR (score = ? AND created_at <= ?))'
      ).bind(gameId, score, score, createdAt),
      env.DB.prepare('INSERT INTO leaderboard (game_id, score, name, created_at) VALUES (?, ?, ?, ?)')
        .bind(gameId, score, name, createdAt),
      env.DB.prepare(`
        DELETE FROM leaderboard WHERE game_id = ? AND id NOT IN (
          SELECT id FROM leaderboard WHERE game_id = ?
          ORDER BY score DESC, created_at ASC, id ASC LIMIT 20
        )
      `).bind(gameId, gameId),
    ]);

    return Response.json({ ok: true, rank: rankResult.results[0].rank });
  } catch {
    return new Response("Internal server error", { status: 500 });
  }
};

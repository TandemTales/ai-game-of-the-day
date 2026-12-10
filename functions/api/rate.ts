import { games } from '../../server/games';
import { ratingStats } from '../../server/ratings';

export const onRequestPost = async ({ request, env }) => {
  const body = await request.json().catch(() => null);
  const stars = typeof body?.stars === 'string' ? Number(body.stars.trim()) : body?.stars;
  if (!games.has(body?.gameId) || !Number.isInteger(stars) || stars < 1 || stars > 5) {
    return new Response('Bad request', { status: 400 });
  }
  try {
    const totals = await env.DB.prepare(`
      INSERT INTO rating_totals (game_id, votes, star_sum) VALUES (?, 1, ?)
      ON CONFLICT (game_id) DO UPDATE SET votes = votes + 1, star_sum = star_sum + excluded.star_sum
      RETURNING votes, star_sum
    `).bind(body.gameId, stars).first();
    return Response.json(ratingStats(totals));
  } catch {
    return new Response('Ratings unavailable', { status: 503 });
  }
};

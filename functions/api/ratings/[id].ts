import { games } from '../../../server/games';
import { ratingStats } from '../../../server/ratings';

export const onRequestGet = async ({ params, env }) => {
  if (!games.has(params.id)) return new Response('Unknown game', { status: 400 });
  try {
    const totals = await env.DB.prepare('SELECT votes, star_sum FROM rating_totals WHERE game_id = ?')
      .bind(params.id).first();
    return Response.json({ ...ratingStats(totals), mine: null });
  } catch {
    return new Response('Ratings unavailable', { status: 503 });
  }
};

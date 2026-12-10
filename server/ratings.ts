export function ratingStats(row: { votes: number; star_sum: number } | null) {
  if (!row) return { votes: 0, average: '0.00' };
  return { votes: row.votes, average: (row.star_sum / row.votes).toFixed(2) };
}

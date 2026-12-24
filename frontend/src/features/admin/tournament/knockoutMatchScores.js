// A read-only projection of official, match-scoped records. This deliberately
// does not finalize a match or alter cumulative team/Phase One standings.
export function knockoutMatchScores({ match, session, transactions = [] }) {
  if (!match?.id || !match.home?.team?.id || !match.away?.team?.id ||
      !Array.isArray(session?.challengeIds)) throw new Error('A resolved match and its stage challenge set are required.');
  const participants = [match.home.team.id, match.away.team.id];
  const totals = new Map(participants.map((id) => [id, 0]));
  const seen = new Set();
  for (const record of transactions) {
    if (record.phase !== 'knockout' || record.matchId !== match.id) continue;
    if (!['award', 'penalty', 'match-adjustment'].includes(record.type)) continue;
    if (record.practice) continue;
    if (!totals.has(record.teamId) || (record.type !== 'match-adjustment' && !session.challengeIds.includes(record.challengeId))) {
      throw new Error('Invalid team or unassigned challenge in match transaction.');
    }
    if (typeof record.id !== 'string' || !record.id || seen.has(record.id) || !Number.isSafeInteger(record.amount)) {
      throw new Error('Invalid or duplicate official match transaction.');
    }
    seen.add(record.id);
    const next = totals.get(record.teamId) + record.amount;
    if (!Number.isSafeInteger(next)) throw new Error('Match score is outside the supported range.');
    totals.set(record.teamId, next);
  }
  return participants.map((id) => totals.get(id));
}

import { matchPresentation } from './sharedWaitingData.js';
import { teamMatchContext } from '../admin/tournament/teamMatchContext.js';
import { MATCH_RESULT_MS } from './sharedWaitingData.js';

// A committed Sudden Death result is deliverable immediately, regardless of
// whether the shared attempt is still running for other matches.
function resultMatches(tournament, teamId) {
  return teamMatchContext(tournament, teamId).confirmed.sort((a, b) => {
    const stage = tournament.sessions?.at(-1)?.index;
    const deathA = a.stage === stage && Boolean(tournament.suddenDeathWinners?.[a.id]);
    const deathB = b.stage === stage && Boolean(tournament.suddenDeathWinners?.[b.id]);
    return Number(deathB) - Number(deathA);
  });
}

export async function playTeamResult({ teamId, locks, storage, snapshot, shouldPlay = () => true, start }) {
  if (!teamId || !locks?.request || !storage) return;
  await locks.request(`code-result-claim:${teamId}`, { ifAvailable: true }, async (lock) => {
    if (!lock || !shouldPlay()) return;
    const { team, competition, tournament } = snapshot();
    if (team?.id !== teamId || team.account !== 'Enabled' || !['knockout', 'completed'].includes(competition.phase)) return;
    for (const match of resultMatches(tournament, teamId)) {
      if (!shouldPlay()) return;
      const committedAt = tournament.confirmedAt?.[match.id];
      if (!Number.isFinite(committedAt)) continue;
      const key = `code-result-seen:${teamId}:${match.id}:${committedAt}`;
      const state = storage.getItem(key);
      if (state === '1' || state === 'COMPLETED') continue;
      if (state && state !== 'PLAYING' && state !== 'PENDING') throw new Error('Invalid result playback state.');
      const loserPlaced = tournament.bracket.placements.some((entry) => entry?.id === match.loser?.id);
      storage.setItem(key, 'PLAYING');
      const completed = await new Promise((resolve) => start({
        key, match, duration: MATCH_RESULT_MS, transferred: Boolean(match.dropTo),
        eliminated: !match.dropTo && !loserPlaced,
      }, resolve));
      if (completed) storage.setItem(key, 'COMPLETED');
      return;
    }
  });
}

// Browser-profile coordination only. A backend must authorize and atomically
// claim participant events across devices.
export async function claimTeamResult({ teamId, locks, storage, snapshot, shouldClaim = () => true }) {
  if (!teamId || !locks?.request || !storage) return null;
  return locks.request(`code-result-claim:${teamId}`, () => {
    if (!shouldClaim()) return null;
    const { team, competition, tournament } = snapshot();
    if (team?.id !== teamId || team.account !== 'Enabled' || !['knockout', 'completed'].includes(competition.phase)) return null;
    for (const match of resultMatches(tournament, teamId)) {
      const committedAt = tournament.confirmedAt?.[match.id];
      if (!Number.isFinite(committedAt)) continue;
      const key = `code-result-seen:${teamId}:${match.id}:${committedAt}`;
      if (storage.getItem(key)) continue;
      const loserPlaced = tournament.bracket.placements.some((entry) => entry?.id === match.loser?.id);
      storage.setItem(key, '1');
      return { key, match, duration: MATCH_RESULT_MS, transferred: Boolean(match.dropTo),
        eliminated: !match.dropTo && !loserPlaced };
    }
    return null;
  });
}

export function teamMatchResult({ competition, tournament, team, now, storage, activeKey }) {
  const presentation = matchPresentation({ competition, tournament, team, now });
  if (presentation?.type !== 'result') return null;
  const { match, start } = presentation;
  const key = `code-result-seen:${team.id}:${match.id}:${start}`;
  try {
    if (key !== activeKey && storage?.getItem(key)) return null;
  } catch { /* A missing browser store does not block the live result. */ }
  return { ...presentation, key, transferred: Boolean(match.dropTo) };
}

export function markTeamResultSeen(key, storage) {
  try { storage?.setItem(key, '1'); } catch { /* session storage is optional */ }
}

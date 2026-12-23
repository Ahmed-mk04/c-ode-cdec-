// Browser-local coordination only. Server transactions remain necessary.
export function lockSharedScores(adapter, { locks, refreshRoster }) {
  const adjust = adapter.adjust.bind(adapter);
  const recordVerdict = adapter.recordVerdict.bind(adapter);
  const confirmPhaseOneRankings = adapter.confirmPhaseOneRankings.bind(adapter);
  const recordTeamAudit = adapter.recordTeamAudit.bind(adapter);
  const perform = (operation) => {
    if (!locks?.request) return Promise.reject(new Error('Cross-tab locking is unavailable. Score changes are disabled in this browser.'));
    return locks.request('code-competition-scores-v1', () => {
      adapter.refreshScores();
      refreshRoster();
      return operation();
    });
  };
  adapter.adjust = (id, amount, reason, expectedScore) => perform(() => {
    if (expectedScore !== undefined && adapter.snapshot().teams.find((team) => team.id === id)?.points !== expectedScore) {
      throw new Error('The score changed in another tab. Cancel and reopen this adjustment.');
    }
    return adjust(id, amount, reason);
  });
  adapter.recordVerdict = (submission, prepare) => perform(() => recordVerdict(prepare ? prepare(submission) : submission));
  adapter.confirmPhaseOneRankings = () => perform(() => confirmPhaseOneRankings());
  adapter.recordTeamAudit = (action, teamId, previous, updated) => perform(() => recordTeamAudit(action, teamId, previous, updated));
  return adapter;
}

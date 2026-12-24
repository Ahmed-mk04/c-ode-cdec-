// Browser-local coordination only. Server transactions remain necessary.
import { planStageFinalization } from '../tournament/planStageFinalization.js';

export function lockSharedScores(adapter, { locks, refreshRoster, refreshTournament = () => {}, stageSchedule = null, now = () => Date.now() }) {
  const adjust = adapter.adjust.bind(adapter);
  const adjustMatch = adapter.adjustMatch.bind(adapter);
  const recordVerdict = adapter.recordVerdict.bind(adapter);
  const confirmPhaseOneRankings = adapter.confirmPhaseOneRankings.bind(adapter);
  const recordTeamAudit = adapter.recordTeamAudit.bind(adapter);
  const acceptSubmission = adapter.acceptSubmission.bind(adapter);
  const finishSubmission = adapter.finishSubmission.bind(adapter);
  const endTournamentStage = adapter.endTournamentStage.bind(adapter);
  const recover = adapter.recoverSubmissions.bind(adapter);
  const startSuddenDeath = adapter.startSuddenDeath.bind(adapter);
  const pauseSuddenDeath = adapter.pauseSuddenDeath.bind(adapter);
  const resumeSuddenDeath = adapter.resumeSuddenDeath.bind(adapter);
  const perform = (operation) => {
    if (!locks?.request) return Promise.reject(new Error('Cross-tab locking is unavailable. Score changes are disabled in this browser.'));
    return locks.request('code-competition-scores-v1', () => {
      adapter.refreshScores();
      refreshRoster();
      refreshTournament();
      return operation();
    });
  };
  const advanceBarrier = () => {
    let current = stageSchedule?.snapshot().sessions.at(-1);
    if (!current || current.status !== 'ended' || !['CLOSING', 'SETTLING', 'READY_TO_FINALIZE'].includes(current.lifecycle)) return;
    if (current.lifecycle === 'CLOSING') {
      stageSchedule.advanceClosure('CLOSING', 'SETTLING');
      current = stageSchedule.snapshot().sessions.at(-1);
    }
    if (adapter.needsRecovery()) recover();
    if (adapter.snapshot().pendingSubmissions.some((item) => item.phase === 'knockout' && (item.stageIndex == null || item.stageIndex === current.index))) return;
    const plan = planStageFinalization({ tournament: stageSchedule.snapshot(), competition: adapter.snapshot(), matchScores: (id) => adapter.matchScores(id) });
    if (current.lifecycle === 'SETTLING') stageSchedule.advanceClosure('SETTLING', 'READY_TO_FINALIZE');
    stageSchedule.commitStage(plan);
  };
  const advanceSuddenDeath = () => {
    const session = stageSchedule?.snapshot().sessions.at(-1);
    const attempt = session?.suddenDeaths?.at(-1);
    if (!attempt || attempt.status === 'ended') return;
    if (adapter.needsRecovery()) recover();
    const state = adapter.snapshot();
    for (const matchId of attempt.matchIds) {
      if (Object.hasOwn(stageSchedule.snapshot().results, matchId)) continue;
      const accepted = state.submissions.filter((entry) => entry.phase === 'sudden-death' &&
        entry.attemptId === attempt.id && entry.matchId === matchId && entry.verdict === 'accepted')
        .sort((a, b) => a.acceptanceSequence - b.acceptanceSequence)[0];
      if (!accepted) continue;
      if (state.pendingSubmissions.some((entry) => entry.phase === 'sudden-death' &&
        entry.attemptId === attempt.id && entry.matchId === matchId &&
        (!Number.isSafeInteger(entry.acceptanceSequence) || entry.acceptanceSequence < accepted.acceptanceSequence))) continue;
      stageSchedule.commitSuddenDeath({
        matchId, attemptId: attempt.id, winnerId: accepted.teamId,
        requestId: accepted.requestId, acceptanceSequence: accepted.acceptanceSequence,
      });
    }
    // A deadline closes acceptance, but never discards accepted pending work.
    const allResolved = attempt.matchIds.every((id) => Object.hasOwn(stageSchedule.snapshot().results, id));
    if ((allResolved || (attempt.status === 'running' && now() >= attempt.endsAt)) &&
        !state.pendingSubmissions.some((entry) => entry.phase === 'sudden-death' && entry.attemptId === attempt.id)) {
      stageSchedule.closeSuddenDeath();
    }
  };
  adapter.startSuddenDeath = (challengeId) => perform(() => {
    advanceBarrier();
    advanceSuddenDeath();
    return startSuddenDeath(challengeId);
  });
  adapter.pauseSuddenDeath = () => perform(() => { const result = pauseSuddenDeath(); advanceSuddenDeath(); return result; });
  adapter.resumeSuddenDeath = () => perform(() => { const result = resumeSuddenDeath(); advanceSuddenDeath(); return result; });
  adapter.resumeSuddenDeathBarrier = () => perform(advanceSuddenDeath);
  adapter.adjust = (id, amount, reason, expectedScore) => perform(() => {
    if (expectedScore !== undefined && adapter.snapshot().teams.find((team) => team.id === id)?.points !== expectedScore) {
      throw new Error('The score changed in another tab. Cancel and reopen this adjustment.');
    }
    return adjust(id, amount, reason);
  });
  adapter.adjustMatch = (id, teamId, amount, reason) => perform(() => adjustMatch(id, teamId, amount, reason));
  adapter.recordVerdict = (submission, prepare) => perform(() => recordVerdict(prepare ? prepare(submission) : submission));
  adapter.acceptSubmission = (request, prepare) => perform(() => acceptSubmission(prepare ? prepare(request) : request));
  adapter.recoverSubmissions = () => perform(() => {
    if (adapter.needsRecovery()) recover();
    advanceBarrier();
    advanceSuddenDeath();
  });
  adapter.submitOfficial = (request, prepare) => perform(() => {
    const previous = adapter.snapshot().submissions.find((entry) => entry.requestId === request.id);
    if (previous) return previous;
    acceptSubmission(prepare(request));
    // Acceptance is durable even if the tab closes before the second write.
    recover();
    advanceSuddenDeath();
    const result = adapter.snapshot().submissions.find((entry) => entry.requestId === request.id);
    if (!result) throw new Error('Submission saved. Earlier judging requires reconciliation.');
    return result;
  });
  adapter.finishSubmission = (id, submission, prepare) => perform(() => {
    const result = finishSubmission(id, prepare ? prepare(submission) : submission);
    advanceBarrier();
    advanceSuddenDeath();
    return result;
  });
  // Close the shared stage under the same lock used for acceptance and
  // settlement. Refreshing the schedule after acquiring it prevents a
  // stale admin tab from reopening or closing a different stage.
  adapter.endTournamentStage = (shared = false, expectedExpiryIndex = null) => perform(() => {
    const result = endTournamentStage(shared, expectedExpiryIndex);
    if (shared) advanceBarrier();
    return result;
  });
  adapter.resumeStageBarrier = () => perform(advanceBarrier);
  adapter.confirmPhaseOneRankings = (options) => perform(() => confirmPhaseOneRankings(options));
  adapter.recordTeamAudit = (action, teamId, previous, updated) => perform(() => recordTeamAudit(action, teamId, previous, updated));
  return adapter;
}

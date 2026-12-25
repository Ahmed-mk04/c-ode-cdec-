import { buildDoubleElimination } from '../../bracket/doubleElimination.js';
import { unresolvedTies } from './suddenDeath.js';

export const TOURNAMENT_STAGES = [
  { name: 'Winners Round of 16', matches: ['W1','W2','W3','W4','W5','W6','W7','W8'] },
  { name: 'Winners Quarterfinals + Losers Round 1', matches: ['W9','W10','W11','W12','L1','L2','L3','L4'] },
  { name: 'Winners Semifinals + Losers Round 2', matches: ['W13','W14','L5','L6','L7','L8'] },
  { name: 'Losers Round 3', matches: ['L9','L10'] },
  { name: 'Losers Round 4', matches: ['L11','L12'] },
  { name: 'Losers Final', matches: ['L13'] },
  { name: 'Winners Final', matches: ['W15'] },
];
export const tournamentStageId = (index) => `stage-${index + 1}`;
export function resolveTournamentStage(value) {
  if (Number.isInteger(value) && TOURNAMENT_STAGES[value]) return value;
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  const match = text.match(/^(?:stage\s*)?([1-7])$/);
  if (match) return Number(match[1]) - 1;
  const index = TOURNAMENT_STAGES.findIndex((stage) => stage.id?.toLowerCase() === text || stage.name.toLowerCase() === text);
  return index >= 0 ? index : null;
}
export const MOCK_MATCH_INTRO_SECONDS = 10;

// Legacy stage IDs are read only until their challenge is explicitly reassigned.
export function assignedStageChallenges(index, challenges, config) {
  return challenges.filter((challenge) => challenge.status === 'published' &&
    (challenge.phase === 'knockout'
      ? Number.isInteger(challenge.tournamentStage) && challenge.tournamentStage === index
      : challenge.phase == null && (config?.challengeIds || []).includes(challenge.id)));
}

const copy = (value) => structuredClone(value);
export function createTournamentSchedule({ now = () => Date.now(), storage = null, storageKey = 'code-tournament-preview-v1', hasPendingStage = () => false } = {}) {
  let teams = [];
  let results = {};
  let confirmedAt = {};
  let sessions = [];
  let configs = Array(7).fill(null);
  let knockoutRoundDurationMinutes = null;
  let ceremony = false;
  let suddenDeathDurationMinutes = 5;
  let suddenDeathWinners = {};
  let stored = null;
  const listeners = new Set();
  const load = () => {
    if (!storage) return;
    const raw = storage.getItem(storageKey);
    if (!raw || raw === stored) return;
    const data = JSON.parse(raw);
    if (!Array.isArray(data.teams) || !Array.isArray(data.sessions) || !Array.isArray(data.configs) || data.configs.length !== 7 || !data.results || typeof data.results !== 'object') throw new Error('Invalid local tournament data.');
    if (data.teams.length) buildDoubleElimination(data.teams, data.results, data.suddenDeathWinners ?? {});
    ({ teams, results, sessions, configs, ceremony } = data);
    knockoutRoundDurationMinutes = data.knockoutRoundDurationMinutes ?? null;
    confirmedAt = data.confirmedAt ?? {};
    suddenDeathDurationMinutes = data.suddenDeathDurationMinutes ?? 5;
    suddenDeathWinners = data.suddenDeathWinners ?? {};
    stored = raw;
  };
  load();
  const draw = () => buildDoubleElimination(teams, results, suddenDeathWinners);
  const matches = () => [...draw().upper, ...draw().lower].flatMap((round) => round.matches);
  const stageComplete = (index) => TOURNAMENT_STAGES[index].matches.every((id) => Object.hasOwn(results, id));
  const durationInfo = () => {
    const values = [...new Set(configs.filter(Boolean).map((config) => config.durationMinutes).filter((value) => Number.isSafeInteger(value) && value > 0))];
    return {
      duration: knockoutRoundDurationMinutes ?? (values.length === 1 ? values[0] : null),
      conflict: knockoutRoundDurationMinutes == null && values.length > 1,
    };
  };
  const adapter = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refresh() { load(); listeners.forEach((listener) => listener()); },
    snapshot() {
      const { duration, conflict } = durationInfo();
      return copy({ teams, results, confirmedAt, sessions, configs, ceremony, suddenDeathDurationMinutes, suddenDeathWinners, knockoutRoundDurationMinutes: duration, durationConflict: conflict, bracket: teams.length ? draw() : null });
    },
    resetCompetition() {
      teams = [];
      results = {};
      confirmedAt = {};
      sessions = [];
      ceremony = false;
      suddenDeathWinners = {};
    },
    configureStage(index, config) {
      if (!Number.isInteger(index) || !TOURNAMENT_STAGES[index] || sessions[index]) throw new Error('Only unstarted stages can be edited.');
      if (!Number.isSafeInteger(config?.durationMinutes) || config.durationMinutes <= 0 || !Number.isSafeInteger(config.durationMinutes * 60)) throw new Error('Enter a positive whole number of minutes.');
      configs[index] = { ...(configs[index] || {}), durationMinutes: config.durationMinutes };
    },
    setSuddenDeathDuration(minutes) {
      if (!Number.isSafeInteger(minutes) || minutes <= 0 || !Number.isSafeInteger(minutes * 60000)) throw new Error('Enter a positive whole number of minutes.');
      if (['running', 'paused'].includes(sessions.at(-1)?.suddenDeaths?.at(-1)?.status)) throw new Error('Sudden Death duration is locked during an attempt.');
      suddenDeathDurationMinutes = minutes;
    },
    startSuddenDeath(challenge) {
      const session = sessions.at(-1);
      if (!session || session.lifecycle !== 'COMPLETED' || hasPendingStage(session.index)) throw new Error('Settle the stage before starting Sudden Death.');
      const matchIds = unresolvedTies(adapter.snapshot());
      if (!matchIds.length) throw new Error('No unresolved tied matches.');
      const attempts = session.suddenDeaths ?? [];
      if (attempts.at(-1) && attempts.at(-1).status !== 'ended') throw new Error('Finish and settle the previous Sudden Death attempt first.');
      if (!challenge || challenge.phase !== 'sudden-death' || challenge.status !== 'published') throw new Error('Choose a published Sudden Death challenge.');
      if (attempts.some((attempt) => attempt.challengeId === challenge.id)) throw new Error('Choose a different challenge for each attempt.');
      const stageMatches = matches();
      const participants = Object.fromEntries(matchIds.map((id) => {
        const match = stageMatches.find((match) => match.id === id);
        if (!match?.home.team || !match.away.team) throw new Error('Match participants are unavailable.');
        return [id, [match.home.team.id, match.away.team.id]];
      }));
      const matchStart = now();
      const endsAt = matchStart + suddenDeathDurationMinutes * 60000;
      if (!Number.isSafeInteger(endsAt)) throw new Error('Invalid Sudden Death deadline.');
      session.suddenDeaths = [...attempts, {
        id: `SD-${session.index}-${attempts.length + 1}`, challengeId: challenge.id,
        matchIds, participants, matchStart, endsAt, durationSeconds: suddenDeathDurationMinutes * 60,
        status: 'running',
      }];
    },
    pauseSuddenDeath() {
      const attempt = sessions.at(-1)?.suddenDeaths?.at(-1);
      if (!attempt || attempt.status !== 'running' || now() >= attempt.endsAt) throw new Error('No running Sudden Death attempt.');
      attempt.pausedAt = now();
      attempt.remainingMs = attempt.endsAt - now();
      attempt.status = 'paused';
    },
    resumeSuddenDeath() {
      const attempt = sessions.at(-1)?.suddenDeaths?.at(-1);
      if (attempt?.status !== 'paused') throw new Error('No paused Sudden Death attempt.');
      attempt.endsAt = now() + attempt.remainingMs;
      attempt.status = 'running';
      delete attempt.remainingMs;
      delete attempt.pausedAt;
    },
    closeSuddenDeath() {
      const attempt = sessions.at(-1)?.suddenDeaths?.at(-1);
      if (!attempt || attempt.status === 'ended') return;
      if (hasPendingStage(sessions.at(-1).index)) throw new Error('Wait for pending Sudden Death submissions.');
      if (unresolvedTies(adapter.snapshot()).length && (attempt.status !== 'running' || now() < attempt.endsAt)) return;
      attempt.status = 'ended';
    },
    commitSuddenDeath({ matchId, attemptId, winnerId, requestId, acceptanceSequence }) {
      if (Object.hasOwn(results, matchId)) return;
      const session = sessions.at(-1);
      const attempt = session?.suddenDeaths?.at(-1);
      const outcome = session?.matchOutcomes?.[matchId];
      if (!attempt || attempt.id !== attemptId || !attempt.matchIds.includes(matchId) ||
          !attempt.participants[matchId].includes(winnerId) || !requestId || !Number.isSafeInteger(acceptanceSequence) ||
          outcome?.status !== 'TIE_BREAKER_REQUIRED') throw new Error('Invalid Sudden Death result.');
      const next = { ...results, [matchId]: [...outcome.scores] };
      const winners = { ...suddenDeathWinners, [matchId]: { winnerId, requestId, acceptanceSequence, attemptId } };
      buildDoubleElimination(teams, next, winners);
      results = next;
      suddenDeathWinners = winners;
      confirmedAt[matchId] = now();
      outcome.status = 'FINALIZED';
      outcome.suddenDeath = copy(winners[matchId]);
    },
    setKnockoutRoundDuration(hours, minutes) {
      if (!Number.isSafeInteger(hours) || hours < 0 || !Number.isSafeInteger(minutes) || minutes < 0 || minutes > 59 ||
          !Number.isSafeInteger(hours * 60 + minutes) || hours * 60 + minutes <= 0) throw new Error('Enter a positive duration in hours and minutes.');
      if (sessions.length && knockoutRoundDurationMinutes != null) throw new Error('Knockout round duration is locked after the tournament starts.');
      if (sessions.length && !durationInfo().conflict && durationInfo().duration != null) throw new Error('Knockout round duration is locked after the tournament starts.');
      knockoutRoundDurationMinutes = hours * 60 + minutes;
    },
    seed(selected) {
      if (teams.length) throw new Error('Tournament seeding is already locked.');
      if (!Array.isArray(selected) || selected.some((team) => !team || team.id == null || !team.name)) throw new Error('Select 16 valid teams in seed order.');
      buildDoubleElimination(selected);
      teams = copy(selected);
    },
    startStage(index, config, availableChallenges) {
      if (!teams.length) throw new Error('Seed the tournament first.');
      if (!Number.isInteger(index) || !TOURNAMENT_STAGES[index] || index !== sessions.length) throw new Error('Stages must start in order and only once.');
      if (index > 0 && !stageComplete(index - 1)) throw new Error('Confirm all results in the previous stage first.');
      if (index > 0 && hasPendingStage(index - 1)) throw new Error('Wait for pending submissions from the previous stage.');
      const stageMatches = matches().filter((match) => TOURNAMENT_STAGES[index].matches.includes(match.id));
      if (stageMatches.length !== TOURNAMENT_STAGES[index].matches.length || stageMatches.some((match) => !match.home.team || !match.away.team || match.home.team.id === match.away.team.id || match.status !== 'upcoming')) throw new Error('Every match must have two resolved, distinct participants.');
      const participants = stageMatches.flatMap((match) => [match.home.team.id, match.away.team.id]);
      if (new Set(participants).size !== participants.length) throw new Error('A team cannot play multiple matches in the same stage.');
      if (!Number.isSafeInteger(config?.countdownSeconds) || config.countdownSeconds < 0 || !Number.isSafeInteger(config.durationSeconds) || config.durationSeconds <= 0) throw new Error('Enter a non-negative countdown and a positive duration in whole seconds.');
      if (!Array.isArray(config.challengeIds) || !config.challengeIds.length || new Set(config.challengeIds).size !== config.challengeIds.length || !Array.isArray(availableChallenges) || config.challengeIds.some((id) => !availableChallenges.some((challenge) => challenge.id === id && challenge.status === 'published'))) throw new Error('Select at least one available published challenge.');
      const startedAt = now();
      const matchStart = startedAt + config.countdownSeconds * 1000;
      const endsAt = matchStart + config.durationSeconds * 1000;
      if (![startedAt, matchStart, endsAt].every(Number.isSafeInteger)) throw new Error('Invalid stage timing.');
      sessions.push({ index, countdownSeconds: config.countdownSeconds, durationSeconds: config.durationSeconds, challengeIds: [...config.challengeIds], countdownStartedAt: startedAt, matchStart, endsAt, status: 'running', lifecycle: 'RUNNING' });
    },
    pauseStage() {
      const session = sessions.at(-1);
      if (!session || session.status !== 'running' || now() >= session.endsAt) throw new Error('No running stage can be paused.');
      // During the VS intro both intervals freeze: the rest of the countdown
      // and the full match, which has not started yet.
      if (now() < session.matchStart) {
        session.introRemainingMs = session.matchStart - now();
        session.remainingMs = session.endsAt - session.matchStart;
      } else session.remainingMs = session.endsAt - now();
      session.pausedAt = now();
      session.status = 'paused';
    },
    resumeStage() {
      const session = sessions.at(-1);
      if (!session || session.status !== 'paused') throw new Error('No paused stage can be resumed.');
      const pausedMs = Math.max(0, now() - (session.pausedAt ?? now()));
      if (session.introRemainingMs != null) {
        session.matchStart = now() + session.introRemainingMs;
        // Shift the shared start so the intro continues where it froze.
        session.countdownStartedAt += pausedMs;
        delete session.introRemainingMs;
      } else {
        session.pausedDurationMs = (session.pausedDurationMs ?? 0) + pausedMs;
        session.pauses = [...(session.pauses ?? []), { at: session.pausedAt ?? now(), durationMs: pausedMs }];
      }
      session.endsAt = Math.max(now(), session.matchStart) + session.remainingMs;
      session.status = 'running';
      delete session.pausedAt;
      delete session.remainingMs;
    },
    addPausedDuration(durationMs) {
      const session = sessions.at(-1);
      if (!session || !Number.isFinite(durationMs) || durationMs < 0) return;
      session.pausedDurationMs = (session.pausedDurationMs ?? 0) + durationMs;
    },
    endStage() {
      const session = sessions.at(-1);
      if (!session || !['running', 'paused'].includes(session.status) || session.introRemainingMs != null || now() < session.matchStart) throw new Error('No active stage can be ended.');
      if (session.status === 'paused' || now() < session.endsAt) session.endsAt = now();
      session.status = 'ended';
      session.lifecycle = 'CLOSING';
      delete session.remainingMs;
      delete session.pausedAt;
    },
    advanceClosure(expected, next) {
      const session = sessions.at(-1);
      if (!session || session.status !== 'ended' || session.lifecycle !== expected) throw new Error('Stage closure state changed.');
      if (!((expected === 'CLOSING' && next === 'SETTLING') ||
            (expected === 'SETTLING' && next === 'READY_TO_FINALIZE'))) throw new Error('Invalid stage closure transition.');
      if (next === 'READY_TO_FINALIZE' && hasPendingStage(session.index)) throw new Error('Wait for pending stage submissions.');
      session.lifecycle = next;
    },
    commitStage(plan) {
      const session = sessions.at(-1);
      if (session?.lifecycle === 'COMPLETED') return;
      if (!session || session.status !== 'ended' || session.lifecycle !== 'READY_TO_FINALIZE') throw new Error('Stage is not ready for finalization.');
      if (hasPendingStage(session.index)) throw new Error('Wait for pending stage submissions.');
      const ids = TOURNAMENT_STAGES[session.index].matches;
      if (!Array.isArray(plan?.matches) || plan.matches.length !== ids.length ||
          new Set(plan.matches.map((entry) => entry.id)).size !== ids.length ||
          plan.matches.some((entry) => !ids.includes(entry.id))) throw new Error('Invalid stage result plan.');
      const next = { ...results };
      const outcomes = {};
      const confirmed = { ...confirmedAt };
      for (const entry of plan.matches) {
        if (entry.status === 'ALREADY_FINALIZED' && Object.hasOwn(next, entry.id)) continue;
        if (!['READY', 'TIE_BREAKER_REQUIRED'].includes(entry.status) ||
            !Array.isArray(entry.scores) || entry.scores.length !== 2 || !entry.scores.every(Number.isSafeInteger) ||
            (entry.scores[0] === entry.scores[1]) !== (entry.status === 'TIE_BREAKER_REQUIRED') ||
            Object.hasOwn(next, entry.id)) throw new Error('Invalid or duplicate match result.');
        outcomes[entry.id] = { status: entry.status === 'READY' ? 'FINALIZED' : entry.status, scores: [...entry.scores] };
        if (entry.status === 'READY') {
          next[entry.id] = [...entry.scores];
          confirmed[entry.id] = now();
        }
      }
      buildDoubleElimination(teams, next, suddenDeathWinners);
      results = next;
      confirmedAt = confirmed;
      session.matchOutcomes = outcomes;
      session.lifecycle = 'COMPLETED';
    },
    confirmResult(id, scores) {
      const session = sessions.at(-1);
      if (!session || !TOURNAMENT_STAGES[session.index].matches.includes(id)) throw new Error('Match does not belong to the current stage.');
      if (Object.hasOwn(results, id)) throw new Error('Match result is already confirmed.');
      if (session.status === 'paused' || now() < session.endsAt) throw new Error('The shared stage timer must finish before confirming results.');
      if (hasPendingStage(session.index)) throw new Error('Wait for pending stage submissions before confirming results.');
      const next = { ...results, [id]: scores };
      buildDoubleElimination(teams, next, suddenDeathWinners);
      results = copy(next);
      confirmedAt[id] = now();
    },
    launchCeremony() {
      if (ceremony) throw new Error('The simulated ceremony is already launched.');
      if (sessions.length !== TOURNAMENT_STAGES.length || !stageComplete(6) || !stageComplete(5) || draw().placements.some((team) => !team)) throw new Error('Confirm all three final placements before launching the ceremony.');
      ceremony = true;
    },
  };
  for (const [name, method] of Object.entries(adapter)) {
    if (['snapshot', 'subscribe', 'refresh'].includes(name)) continue;
    adapter[name] = (...args) => {
      if (storage && storage.getItem(storageKey) !== stored) throw new Error('Tournament changed in another tab. Refresh and try again.');
      const previous = copy({ teams, results, confirmedAt, sessions, configs, ceremony, knockoutRoundDurationMinutes, suddenDeathDurationMinutes, suddenDeathWinners });
      try {
        const value = method(...args);
        if (storage) {
          const raw = JSON.stringify({ teams, results, confirmedAt, sessions, configs, ceremony, knockoutRoundDurationMinutes, suddenDeathDurationMinutes, suddenDeathWinners });
          storage.setItem(storageKey, raw);
          stored = raw;
        }
        listeners.forEach((listener) => listener());
        return value;
      } catch (error) { ({ teams, results, confirmedAt, sessions, configs, ceremony, knockoutRoundDurationMinutes, suddenDeathDurationMinutes, suddenDeathWinners } = previous); throw error; }
    };
  }
  return adapter;
}

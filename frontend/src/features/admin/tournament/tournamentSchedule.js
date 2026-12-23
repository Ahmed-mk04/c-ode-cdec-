import { buildDoubleElimination } from '../../bracket/doubleElimination.js';

export const TOURNAMENT_STAGES = [
  { name: 'Winners Round of 16', matches: ['W1','W2','W3','W4','W5','W6','W7','W8'] },
  { name: 'Winners Quarterfinals + Losers Round 1', matches: ['W9','W10','W11','W12','L1','L2','L3','L4'] },
  { name: 'Winners Semifinals + Losers Round 2', matches: ['W13','W14','L5','L6','L7','L8'] },
  { name: 'Losers Round 3', matches: ['L9','L10'] },
  { name: 'Losers Round 4', matches: ['L11','L12'] },
  { name: 'Losers Final', matches: ['L13'] },
  { name: 'Winners Final', matches: ['W15'] },
];
export const MOCK_MATCH_INTRO_SECONDS = 10;

// Legacy stage IDs are read only until their challenge is explicitly reassigned.
export function assignedStageChallenges(index, challenges, config) {
  return challenges.filter((challenge) => challenge.status === 'published' &&
    (challenge.phase === 'knockout'
      ? Number.isInteger(challenge.tournamentStage) && challenge.tournamentStage === index
      : challenge.phase == null && (config?.challengeIds || []).includes(challenge.id)));
}

const copy = (value) => structuredClone(value);
export function createTournamentSchedule({ now = () => Date.now(), storage = null, storageKey = 'code-tournament-preview-v1' } = {}) {
  let teams = [];
  let results = {};
  let confirmedAt = {};
  let sessions = [];
  let configs = Array(7).fill(null);
  let ceremony = false;
  let stored = null;
  const listeners = new Set();
  const load = () => {
    if (!storage) return;
    const raw = storage.getItem(storageKey);
    if (!raw || raw === stored) return;
    const data = JSON.parse(raw);
    if (!Array.isArray(data.teams) || !Array.isArray(data.sessions) || !Array.isArray(data.configs) || data.configs.length !== 7 || !data.results || typeof data.results !== 'object') throw new Error('Invalid local tournament data.');
    if (data.teams.length) buildDoubleElimination(data.teams, data.results);
    ({ teams, results, sessions, configs, ceremony } = data);
    confirmedAt = data.confirmedAt ?? {};
    stored = raw;
  };
  load();
  const draw = () => buildDoubleElimination(teams, results);
  const matches = () => [...draw().upper, ...draw().lower].flatMap((round) => round.matches);
  const stageComplete = (index) => TOURNAMENT_STAGES[index].matches.every((id) => Object.hasOwn(results, id));
  const adapter = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refresh() { load(); listeners.forEach((listener) => listener()); },
    snapshot() {
      return copy({ teams, results, confirmedAt, sessions, configs, ceremony, bracket: teams.length ? draw() : null });
    },
    configureStage(index, config) {
      if (!Number.isInteger(index) || !TOURNAMENT_STAGES[index] || sessions[index]) throw new Error('Only unstarted stages can be edited.');
      if (!Number.isSafeInteger(config?.durationMinutes) || config.durationMinutes <= 0 || !Number.isSafeInteger(config.durationMinutes * 60)) throw new Error('Enter a positive whole number of minutes.');
      configs[index] = { ...(configs[index] || {}), durationMinutes: config.durationMinutes };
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
      sessions.push({ index, countdownSeconds: config.countdownSeconds, durationSeconds: config.durationSeconds, challengeIds: [...config.challengeIds], countdownStartedAt: startedAt, matchStart, endsAt, status: 'running' });
    },
    pauseStage() {
      const session = sessions.at(-1);
      if (!session || session.status !== 'running' || now() >= session.endsAt || now() < session.matchStart) throw new Error('No running stage can be paused.');
      session.remainingMs = session.endsAt - now();
      session.status = 'paused';
    },
    resumeStage() {
      const session = sessions.at(-1);
      if (!session || session.status !== 'paused') throw new Error('No paused stage can be resumed.');
      session.endsAt = now() + session.remainingMs;
      session.status = 'running';
      delete session.remainingMs;
    },
    endStage() {
      const session = sessions.at(-1);
      if (!session || !['running', 'paused'].includes(session.status) || now() < session.matchStart) throw new Error('No active stage can be ended.');
      session.endsAt = now();
      session.status = 'ended';
      delete session.remainingMs;
    },
    confirmResult(id, scores) {
      const session = sessions.at(-1);
      if (!session || !TOURNAMENT_STAGES[session.index].matches.includes(id)) throw new Error('Match does not belong to the current stage.');
      if (Object.hasOwn(results, id)) throw new Error('Match result is already confirmed.');
      if (session.status === 'paused' || now() < session.endsAt) throw new Error('The shared stage timer must finish before confirming results.');
      const next = { ...results, [id]: scores };
      buildDoubleElimination(teams, next);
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
      const previous = copy({ teams, results, confirmedAt, sessions, configs, ceremony });
      try {
        const value = method(...args);
        if (storage) {
          const raw = JSON.stringify({ teams, results, confirmedAt, sessions, configs, ceremony });
          storage.setItem(storageKey, raw);
          stored = raw;
        }
        listeners.forEach((listener) => listener());
        return value;
      } catch (error) { ({ teams, results, confirmedAt, sessions, configs, ceremony } = previous); throw error; }
    };
  }
  return adapter;
}

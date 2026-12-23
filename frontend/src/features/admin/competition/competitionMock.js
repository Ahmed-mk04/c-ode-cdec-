import { rewardAt } from '../../arena-editor/scoring.js';
import { assignedStageChallenges, MOCK_MATCH_INTRO_SECONDS, TOURNAMENT_STAGES } from '../tournament/tournamentSchedule.js';
import { resolveWave } from '../challenges/waveAssignment.js';
import { mockCompetition } from '../../arena-editor/mockConfig.js';

// Development-only state. This is not an authorization or scoring boundary.
const transitions = {
  preparation: { openWaiting: 'waiting' },
  waiting: { playOpening: 'opening' },
  opening: { completeOpening: 'opening-complete', returnToWaiting: 'waiting' },
  'opening-complete': { startPhaseOne: 'phase-one', returnToWaiting: 'waiting' },
  'phase-one': { pause: 'phase-one-paused', endPhaseOne: 'phase-one-ended' },
  'phase-one-paused': { resume: 'phase-one' },
  'phase-one-ended': { beginKnockout: 'knockout' },
  knockout: { endCompetition: 'completed' },
  completed: {},
};
export const TRANSITION_LABELS = {
  openWaiting: 'Open Waiting Room', playOpening: 'Play Cinematic Opening', completeOpening: 'Mark opening complete', startPhaseOne: 'Start Phase One',
  pause: 'Pause Phase One', resume: 'Resume Phase One',
  endPhaseOne: 'End Phase One', beginKnockout: 'Transition to knockout',
  endCompetition: 'End competition',
};
const penalized = new Set(['wrong-answer', 'compilation-error', 'runtime-error', 'time-limit-exceeded', 'memory-limit-exceeded']);
const clone = (value) => structuredClone(value);
const contextActions = new Set(['Competition transition', 'Announcement', 'Participant music', 'Practice mode', 'Create wave', 'Rename wave', 'Reorder wave', 'Delete wave', 'Unlock wave']);
const teamAuditActions = new Set(['Create team', 'Edit team identity', 'Reset team password', 'Enable team account', 'Disable team account', 'Disconnect team session', 'Update participant music', 'Confirm credential distribution', 'Delete team']);
const teamAuditValue = (value) => value === null || value === undefined ? null : clone(value);
export const PARTICIPANT_OPENING_MS = 10_000;
export const participantMusicAllowed = (state, team) => Boolean(team && !state.participantMusicMuted && !team.musicMuted);
export const participantOpeningReady = (state, now) => Number.isFinite(state.participantOpeningAt) && now >= state.participantOpeningAt + PARTICIPANT_OPENING_MS;
export const canFinishCompetition = (tournament) => Boolean(placementsConfirmed(tournament) &&
  TOURNAMENT_STAGES.every(({ matches }) => matches.every((id) => Object.hasOwn(tournament.results, id))));
const isContextActivity = (entry) => contextActions.has(entry.action);
const newestActivity = (entries) => entries.sort((a, b) => b.time.localeCompare(a.time) || Number(b.id.split('-').at(-1)) - Number(a.id.split('-').at(-1)));
const nonnegativeInteger = (value) => Number.isSafeInteger(value) && value >= 0;
const CEREMONY_STAGES = ['opening', 'third', 'second', 'champion', 'podium', 'closing'];
const CEREMONY_PROGRAMS = ['championship', 'podium', 'closing'];
const ceremonyProgram = (stage) => stage === 'podium' || stage === 'closing' ? stage : ['opening', 'third', 'second', 'champion'].includes(stage) ? 'championship' : null;
const placementsConfirmed = (tournamentState) => {
  const placements = tournamentState?.bracket?.placements || [];
  return placements.length >= 3 && placements.slice(0, 3).every(Boolean);
};
const currentStageIndex = (tournamentState) => {
  const sessions = tournamentState?.sessions || [];
  const last = sessions.at(-1);
  const lastComplete = last && TOURNAMENT_STAGES[last.index].matches.every((id) => Object.hasOwn(tournamentState.results, id));
  return Math.min(last && !lastComplete ? last.index : sessions.length, TOURNAMENT_STAGES.length - 1);
};

export function validateScoring(s) {
  if (!s || !['initialPoints', 'decayInterval', 'decayAmount', 'minimumPoints', 'wrongPenalty'].every((key) => nonnegativeInteger(s[key])) || s.decayInterval === 0 || s.minimumPoints > s.initialPoints) {
    throw new Error('Use non-negative whole numbers, a positive decay interval, and a minimum not exceeding initial points.');
  }
  return true;
}

export function filterSubmissions(submissions, { query = '', verdict = 'all', language = 'all', phase = 'all', stage = 'all', sort = 'time' } = {}) {
  const needle = query.trim().toLowerCase();
  return submissions.filter((item) => [item.id, item.teamId, item.teamName, item.challengeId, item.challengeTitle, item.language, item.languageLabel]
    .some((value) => String(value ?? '').toLowerCase().includes(needle)) &&
    (verdict === 'all' || item.verdict === verdict) &&
    (language === 'all' || item.language === language) &&
    (phase === 'all' || item.phase === phase) &&
    (stage === 'all' || (item.stageLabel ?? item.stage ?? '') === stage))
    .sort((a, b) => sort === 'time'
      ? String(b.time ?? '').localeCompare(String(a.time ?? '')) || String(b.id ?? '').localeCompare(String(a.id ?? ''), undefined, { numeric: true })
      : String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''), undefined, { numeric: true }));
}

export function createCompetitionMock({ teams = [], now = () => Date.now(), actor = 'Preview administrator', tournament = null, demoTournament = null, storage = null, storageKey = 'code-competition-scores-v1', tournamentMode = 'demo' } = {}) {
  let state = {
    phase: 'preparation', phaseOneClock: null, participantOpeningAt: null, participantMusicMuted: true, practiceEnabled: false, announcement: '', scoring: null, profiles: [],
    tournamentMode, confirmedPhaseOneRankings: null, presentation: { kind: null, completed: false, stageIndex: null, audioMuted: false, program: null, matchId: null, black: false, ceremonyStage: 'standby', sequence: 0, ready: true },
    teams: teams.map(({ id, name, points, solved, submissions }) => ({ id, name, active: true, points: Number.isSafeInteger(points) ? points : 0, solved: Number.isSafeInteger(solved) ? solved : 0, submissions: Number.isSafeInteger(submissions) ? submissions : 0, penalties: 0 })),
    waves: [], transactions: [], submissions: [], firstAccepted: {}, awarded: {}, activity: [],
  };
  let serial = 0;
  let stored = null;
  let contextStored = null;
  const contextKey = 'code-competition-context-v1';
  const loadContext = () => {
    if (!storage) return;
    const raw = storage.getItem(contextKey);
    if (raw === contextStored) return;
    const data = raw === null ? { phase: 'preparation', waves: [] } : JSON.parse(raw);
    if (!Object.hasOwn(transitions, data.phase) || !Array.isArray(data.waves)) throw new Error('Invalid local competition context.');
    state.phase = data.phase;
    state.announcement = data.announcement ?? '';
    state.participantOpeningAt = data.participantOpeningAt ?? null;
    state.participantMusicMuted = data.participantMusicMuted ?? true;
    state.practiceEnabled = data.practiceEnabled ?? false;
    if (raw === null || Array.isArray(data.activity)) {
      state.activity = newestActivity([...state.activity.filter((entry) => !isContextActivity(entry)), ...(data.activity ?? [])]);
    }
    state.phaseOneClock = data.phaseOneClock ?? null;
    state.waves = data.waves;
    if (Number.isSafeInteger(data.serial)) serial = Math.max(serial, data.serial);
    contextStored = raw;
  };
  const loadScores = () => {
    if (!storage) return;
    const raw = storage.getItem(storageKey);
    if (!raw || raw === stored) return;
    const data = JSON.parse(raw);
    if (!Array.isArray(data.teams) || !Array.isArray(data.transactions) || !Array.isArray(data.activity) || !Number.isSafeInteger(data.serial)) throw new Error('Invalid local competition data.');
    state.teams = data.teams;
    state.transactions = data.transactions;
    const contextActivity = contextStored === null ? data.activity.filter(isContextActivity) : state.activity.filter(isContextActivity);
    state.activity = newestActivity([...data.activity.filter((entry) => !isContextActivity(entry)), ...contextActivity]);
    const sourceById = new Map(state.submissions.map(({ id, code }) => [id, code]));
    const submissions = data.submissions ?? data.transactions.filter((entry) => entry.type === 'award' || entry.type === 'penalty');
    state.submissions = submissions.map((entry) => ({ ...entry, code: entry.code ?? sourceById.get(entry.id) ?? '' }));
    state.firstAccepted = data.firstAccepted || {};
    state.awarded = data.awarded || {};
    state.confirmedPhaseOneRankings = data.confirmedPhaseOneRankings ?? null;
    serial = Math.max(serial, data.serial);
    stored = raw;
  };
  loadScores();
  loadContext();
  const stamp = () => new Date(now()).toISOString();
  const audit = (action, entity, previous, updated, reason = '') => {
    state.activity.unshift({ id: `AUD-${contextActions.has(action) ? 'CTX-' : ''}${++serial}`, time: stamp(), actor, action, entity, previous, updated, reason });
  };
  const getTeam = (id) => {
    const team = state.teams.find((item) => item.id === id);
    if (!team) throw new Error('Team not found.');
    return team;
  };
  const activeTournament = () => state.tournamentMode === 'demo' ? demoTournament : tournament;
  const listeners = new Set();
  const adapter = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refreshScores() { loadScores(); loadContext(); listeners.forEach((listener) => listener()); },
    confirmPhaseOneRankings() {
      if (state.phase !== 'phase-one-ended') throw new Error('End Phase One before confirming rankings.');
      state.confirmedPhaseOneRankings = state.teams.filter((team) => team.active).sort((a, b) => b.points - a.points || String(a.id).localeCompare(String(b.id))).map((team, index) => ({ teamId: team.id, rank: index + 1, points: team.points, solved: team.solved }));
      audit('Confirm Phase One rankings', 'competition', null, clone(state.confirmedPhaseOneRankings));
    },
    snapshot: () => ({ ...clone(state), tournament: activeTournament()?.snapshot() ?? null }),
    setTournamentMode(mode) {
      if (!['demo', 'shared'].includes(mode)) throw new Error('Unknown tournament source.');
      const current = activeTournament()?.snapshot().sessions.at(-1);
      if (current && (current.status === 'paused' || (current.status === 'running' && now() < current.endsAt))) throw new Error('Cannot switch tournament source during an active stage.');
      state.tournamentMode = mode;
      state.presentation = { ...state.presentation, kind: null, completed: false, stageIndex: null, ready: true };
    },
    present(kind) {
      if (!['opening', 'vs', 'countdown', 'rankings', 'victory', 'championship'].includes(kind)) throw new Error('Unknown presentation.');
      if (state.presentation.kind && !state.presentation.completed) throw new Error('Complete the current simulated presentation first.');
      const tournamentState = activeTournament()?.snapshot();
      const index = tournamentState?.sessions.length ?? 0;
      if (kind === 'opening') {
        if (state.phase !== 'waiting') throw new Error('Opening is available in the waiting room.');
        this.transition('playOpening');
      }
      if (kind === 'vs' && (state.phase !== 'knockout' || !tournamentState?.bracket || !tournamentState.configs[index])) throw new Error('Configure the next tournament stage first.');
      if (kind === 'countdown' && (state.presentation.kind !== 'vs' || !state.presentation.completed || state.presentation.stageIndex !== index)) throw new Error('Complete the simulated VS intro first.');
      if (kind === 'championship') {
        const schedule = activeTournament();
        if (!schedule) throw new Error('No tournament is available.');
        schedule.launchCeremony();
      }
      state.presentation = { ...state.presentation, kind, completed: false, stageIndex: ['vs', 'countdown'].includes(kind) ? index : null };
    },
    completePresentation() {
      const { kind, completed } = state.presentation;
      if (!kind || completed) throw new Error('No presentation is awaiting completion.');
      if (kind === 'opening') this.transition('completeOpening');
      state.presentation.completed = true;
    },
    setPresentationMuted(muted) { state.presentation.audioMuted = Boolean(muted); },
    showProjectorScene(scene, matchId = null) {
      const kinds = ['waiting', 'opening', 'rankings', 'leader', 'bracket', 'vs', 'victory', 'championship', 'podium', 'closing'];
      if (!kinds.includes(scene)) throw new Error('Unknown projector scene.');
      const tournamentState = activeTournament()?.snapshot();
      const matches = tournamentState?.bracket ? [...tournamentState.bracket.upper, ...tournamentState.bracket.lower].flatMap((round) => round.matches) : [];
      const match = matches.find((item) => item.id === matchId);
      const pending = state.presentation;
      if (pending.kind && !pending.completed && ['opening', 'vs', 'countdown'].includes(pending.kind) && scene !== pending.kind) {
        throw new Error(pending.kind === 'vs'
          ? 'Wait for the simulated VS intro and countdown to complete.'
          : pending.kind === 'opening' ? 'Complete the simulated opening before changing the projector program.' : 'Complete the simulated countdown before changing the projector program.');
      }
      if (scene === 'vs') {
        if (state.phase !== 'knockout') throw new Error('VS Battle Intro is available during the knockout tournament.');
        if (!match || !TOURNAMENT_STAGES[currentStageIndex(tournamentState)].matches.includes(match.id)) throw new Error('Select a resolved matchup from the current synchronized stage.');
        if (!match.home.team || !match.away.team) throw new Error('Select a resolved matchup from the current synchronized stage.');
      }
      if (scene === 'victory' && (!match || match.status !== 'finished')) throw new Error('Select a confirmed match result.');
      if (CEREMONY_PROGRAMS.includes(scene)) {
        if (!placementsConfirmed(tournamentState)) throw new Error('Confirm all three final placements first.');
        if (scene === 'championship') {
          if (!tournamentState.ceremony) {
            this.present('championship');
            state.presentation.ceremonyStage = 'opening';
          } else if (state.presentation.ceremonyStage === 'standby') {
            state.presentation.ceremonyStage = 'opening';
          }
          if (ceremonyProgram(state.presentation.ceremonyStage) !== 'championship') throw new Error('The ceremony is already past the championship reveal. Advance in order using the current ceremony scene.');
        } else {
          if (!tournamentState.ceremony) throw new Error('Start the championship ceremony first.');
          if (state.presentation.ceremonyStage !== scene) throw new Error(scene === 'podium' ? 'Advance the ceremony in order before showing the final podium.' : 'Advance the ceremony in order before showing Case Closed.');
        }
      } else {
        if (scene === 'opening' && state.phase === 'waiting') this.present('opening');
        else if (scene === 'opening' && !['opening', 'opening-complete', 'phase-one', 'phase-one-paused', 'phase-one-ended', 'knockout', 'completed'].includes(state.phase)) throw new Error('Open the waiting room before presenting the opening.');
        if (scene === 'vs') {
          const nextStage = TOURNAMENT_STAGES[(tournamentState?.sessions || []).length];
          const readyForGate = !pending.kind || pending.completed;
          if (state.presentation.kind !== 'vs' && state.presentation.kind !== 'countdown' && readyForGate && nextStage?.matches.includes(matchId)) this.present('vs');
        }
      }
      state.presentation.program = scene;
      state.presentation.matchId = ['vs', 'victory'].includes(scene) ? matchId : null;
      state.presentation.black = false;
      state.presentation.ready = !CEREMONY_PROGRAMS.includes(scene);
      state.presentation.sequence = (state.presentation.sequence || 0) + 1;
    },
    setProjectorBlack(black) { state.presentation.black = Boolean(black); },
    setPresentationReady(ready) {
      const next = Boolean(ready);
      if (next) {
        if (!CEREMONY_PROGRAMS.includes(state.presentation.program)) throw new Error('No ceremony presentation is on air.');
        if (state.presentation.program !== ceremonyProgram(state.presentation.ceremonyStage)) throw new Error('The projector program does not match the current ceremony stage.');
      }
      state.presentation.ready = next;
    },
    advanceCeremony() {
      const tournamentState = activeTournament()?.snapshot();
      if (!tournamentState?.ceremony) throw new Error('Start the ceremony after confirming placements.');
      if (!placementsConfirmed(tournamentState)) throw new Error('Confirm all three final placements first.');
      if (!CEREMONY_PROGRAMS.includes(state.presentation.program)) throw new Error('Show the ceremony on the projector before advancing.');
      if (state.presentation.program !== ceremonyProgram(state.presentation.ceremonyStage)) throw new Error('Show the current ceremony stage on the projector before advancing.');
      const index = CEREMONY_STAGES.indexOf(state.presentation.ceremonyStage);
      if (index < 0 || index >= CEREMONY_STAGES.length - 1) throw new Error('No further ceremony reveal is available.');
      if (state.presentation.black) throw new Error('Restore the projector screen before advancing the ceremony.');
      if (!state.presentation.ready) throw new Error('Wait for the current ceremony reveal to finish before advancing.');
      const next = CEREMONY_STAGES[index + 1];
      state.presentation.ceremonyStage = next;
      state.presentation.program = ceremonyProgram(next);
      state.presentation.ready = false;
      state.presentation.sequence = (state.presentation.sequence || 0) + 1;
      if (next === 'closing') state.presentation.completed = true;
    },
    startTournamentStage(challenges, shared = false) {
      const schedule = shared ? tournament : activeTournament();
      const snapshot = schedule?.snapshot();
      const index = snapshot?.sessions.length;
      const config = snapshot?.configs[index];
      if (state.phase !== 'knockout' || !config) throw new Error('Configure the next stage during the knockout phase.');
      const challengeIds = assignedStageChallenges(index, challenges, config).map((challenge) => challenge.id);
      const countdownSeconds = shared || state.tournamentMode === 'shared' ? MOCK_MATCH_INTRO_SECONDS : 0;
      schedule.startStage(index, { countdownSeconds, durationSeconds: config.durationMinutes * 60, challengeIds }, challenges);
      if (!shared) state.presentation = { ...state.presentation, kind: null, completed: false, stageIndex: null, ready: true };
    },
    pauseTournamentStage(shared = false) { (shared ? tournament : activeTournament()).pauseStage(); },
    resumeTournamentStage(shared = false) { (shared ? tournament : activeTournament()).resumeStage(); },
    endTournamentStage(shared = false) { (shared ? tournament : activeTournament()).endStage(); },
    allowed: () => Object.keys(transitions[state.phase]),
    syncTeams(teams) {
      const active = teams.map(({ id, name }) => {
        const existing = state.teams.find((team) => team.id === id);
        return existing ? { ...existing, name, active: true } : { id, name, active: true, points: 0, solved: 0, submissions: 0, penalties: 0 };
      });
      const removed = state.teams.filter((team) => !teams.some((item) => item.id === team.id) && (team.submissions > 0 || state.transactions.some((entry) => entry.teamId === team.id))).map((team) => ({ ...team, active: false }));
      state.teams = [...active, ...removed];
    },
    transition(action, { shared = false, participantOpening = false } = {}) {
      const openingReady = state.phase === 'opening' && action === 'startPhaseOne' && participantOpeningReady(state, now());
      const next = openingReady ? 'phase-one' : transitions[state.phase]?.[action];
      if (!next) throw new Error('This transition is not available in the current state.');
      if (action === 'returnToWaiting' && !Number.isFinite(state.participantOpeningAt)) throw new Error('Only the participant opening can return to Waiting Room here.');
      if (action === 'endCompetition' && (shared || state.tournamentMode === 'shared') && !canFinishCompetition((shared ? tournament : activeTournament())?.snapshot())) {
        throw new Error('Confirm all tournament results and final placements before finishing.');
      }
      if (action === 'playOpening' && participantOpening) state.participantOpeningAt = now();
      if (action === 'returnToWaiting' || action === 'startPhaseOne') state.participantOpeningAt = null;
      const clock = state.phaseOneClock;
      if (action === 'startPhaseOne') {
        const durationMs = mockCompetition.durationSeconds * 1000;
        state.phaseOneClock = { durationMs, endsAt: now() + durationMs, remainingMs: null };
      } else if (action === 'pause' && clock) {
        state.phaseOneClock = { ...clock, endsAt: null, remainingMs: Math.max(0, clock.endsAt - now()) };
      } else if (action === 'resume' && clock) {
        state.phaseOneClock = { ...clock, endsAt: now() + clock.remainingMs, remainingMs: null };
      } else if (action === 'endPhaseOne') {
        state.phaseOneClock = null;
      }
      const previous = state.phase; state.phase = next;
      audit('Competition transition', 'competition', previous, next);
      return clone(state);
    },
    announce(text) {
      if (typeof text !== 'string' || !text.trim()) throw new Error('Enter an announcement.');
      const previous = state.announcement; state.announcement = text.trim();
      audit('Announcement', 'competition', previous, state.announcement);
    },
    setParticipantMusicMuted(muted) {
      const previous = state.participantMusicMuted;
      state.participantMusicMuted = Boolean(muted);
      audit('Participant music', 'competition', previous, state.participantMusicMuted);
    },
    setPracticeEnabled(enabled) {
      const previous = state.practiceEnabled;
      state.practiceEnabled = Boolean(enabled);
      audit('Practice mode', 'competition', previous, state.practiceEnabled);
    },
    setScoring(config) {
      validateScoring(config);
      const previous = clone(state.scoring);
      state.scoring = clone(config);
      audit('Scoring settings', 'scoring', previous, clone(config));
    },
    saveProfile(profile) {
      if (typeof profile?.name !== 'string' || !profile.name.trim()) throw new Error('Profile name is required.');
      validateScoring({ ...profile.scoring, wrongPenalty: 0 });
      if (state.profiles.some((item) => item.id !== profile.id && item.name.toLowerCase() === profile.name.trim().toLowerCase())) throw new Error('Profile name already exists.');
      const existing = state.profiles.find((item) => item.id === profile.id);
      const next = { id: existing?.id ?? `PROFILE-${++serial}`, name: profile.name.trim(), difficulty: typeof profile.difficulty === 'string' ? profile.difficulty.trim() : '', scoring: clone(profile.scoring) };
      state.profiles = existing ? state.profiles.map((item) => item.id === existing.id ? next : item) : [...state.profiles, next];
      audit(existing ? 'Update scoring profile' : 'Create scoring profile', next.id, existing ? clone(existing) : null, clone(next));
      return clone(next);
    },
    removeProfile(id, challenges) {
      const profile = state.profiles.find((item) => item.id === id);
      if (!profile) throw new Error('Profile not found.');
      if (challenges.some((item) => item.scoringMode === 'profile' && item.scoringProfileId === id)) throw new Error('Profile is assigned to a challenge. Reassign it first.');
      state.profiles = state.profiles.filter((item) => item.id !== id);
      audit('Delete scoring profile', id, profile.name, null);
    },
    recordTeamAudit(action, teamId, previous, updated) {
      if (!teamAuditActions.has(action) || typeof teamId !== 'string' || !teamId) throw new Error('Invalid team audit event.');
      audit(action, teamId, teamAuditValue(previous), teamAuditValue(updated));
    },
    auditScoringChange(ids, action) {
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string') || typeof action !== 'string') throw new Error('Invalid scoring audit event.');
      audit(action, ids.join(', '), null, `${ids.length} challenge(s)`);
    },
    adjust(teamId, amount, reason) {
      const team = getTeam(teamId);
      if (!team.active) throw new Error('This team is no longer active.');
      if (!Number.isSafeInteger(amount) || amount === 0) throw new Error('Adjustment must be a non-zero whole number.');
      if (typeof reason !== 'string' || !reason.trim()) throw new Error('A reason is required.');
      if (!Number.isSafeInteger(team.points + amount)) throw new Error('Resulting score is outside the supported range.');
      const before = team.points; team.points += amount;
      const record = { id: `TX-${++serial}`, time: stamp(), actor, teamId, amount, before, after: team.points, reason: reason.trim(), type: 'adjustment' };
      state.transactions.unshift(record);
      audit('Score adjustment', teamId, before, team.points, record.reason);
      return clone(record);
    },
    addWave(name) {
      if (typeof name !== 'string' || !name.trim()) throw new Error('Wave name is required.');
      if (state.waves.some((wave) => wave.name.toLowerCase() === name.trim().toLowerCase())) throw new Error('Wave name already exists.');
      const wave = { id: `WAVE-${++serial}`, name: name.trim(), unlocked: false };
      state.waves.push(wave); audit('Create wave', wave.id, null, wave.name);
      return clone(wave);
    },
    renameWave(id, name, challenges) {
      const wave = state.waves.find((item) => item.id === id);
      if (!wave) throw new Error('Wave not found.');
      const next = typeof name === 'string' ? name.trim() : '';
      if (!next) throw new Error('Wave name is required.');
      if (state.waves.some((item) => item.id !== id && item.name.toLowerCase() === next.toLowerCase())) throw new Error('Wave name already exists.');
      const previous = wave.name;
      challenges.renameWave(previous, next, id, state.waves);
      wave.name = next;
      audit('Rename wave', id, previous, next);
    },
    moveWave(id, direction) {
      const index = state.waves.findIndex((item) => item.id === id);
      const next = index + direction;
      if (index < 0 || ![-1, 1].includes(direction) || next < 0 || next >= state.waves.length) throw new Error('Wave cannot be moved in that direction.');
      [state.waves[index], state.waves[next]] = [state.waves[next], state.waves[index]];
      audit('Reorder wave', id, index, next);
    },
    removeWave(id, challenges) {
      const wave = state.waves.find((item) => item.id === id);
      if (!wave) throw new Error('Wave not found.');
      if (challenges.some((item) => item.phase !== 'knockout' && resolveWave(item, state.waves).wave?.id === id)) throw new Error('Only empty waves can be deleted.');
      state.waves = state.waves.filter((item) => item.id !== id);
      audit('Delete wave', id, wave.name, null);
    },
    unlockWave(id) {
      if (state.phase !== 'phase-one') throw new Error('Waves can only unlock during Phase One.');
      const wave = state.waves.find((item) => item.id === id);
      if (!wave || wave.unlocked) throw new Error('Wave is unavailable or already unlocked.');
      wave.unlocked = true; audit('Unlock wave', wave.id, 'locked', 'unlocked');
    },
    // Simulation-only integration point for future judging events.
    recordVerdict({ teamId, challengeId, phase, verdict, scoring, language = '', code = '', duration = null, memory = null, publicTests = null, hiddenTests = null, passed = null, total = null, stage = null, matchId = null, teamName = '', challengeTitle = '', practice = false, at = now() }) {
      const team = getTeam(teamId);
      if (!team.active) throw new Error('This team is no longer active.');
      validateScoring(scoring);
      if (!challengeId || !phase || !Number.isFinite(at) || !Number.isFinite(new Date(at).getTime())) throw new Error('Challenge, scoring phase and valid timestamp are required.');
      if (!['accepted', ...penalized, 'internal-error'].includes(verdict)) throw new Error('Unknown verdict.');
      if (practice) return { amount: 0, practice: true };
      const challengeKey = JSON.stringify([phase, challengeId]);
      const awardKey = JSON.stringify([phase, challengeId, teamId]);
      const before = team.points;
      let amount = 0;
      const newlyAccepted = verdict === 'accepted' && !state.awarded[awardKey];
      const penalizedVerdict = penalized.has(verdict);
      if (newlyAccepted) {
        const firstAcceptedAt = state.firstAccepted[challengeKey] ?? null;
        if (firstAcceptedAt !== null && at < firstAcceptedAt) throw new Error('Submission timestamp precedes the recorded first acceptance.');
        amount = rewardAt({ ...scoring, decayIntervalSeconds: scoring.decayInterval, firstAcceptedAt }, at).points;
      } else if (penalizedVerdict) {
        amount = -scoring.wrongPenalty;
      }
      if (!Number.isSafeInteger(team.points + amount) || (penalizedVerdict && !Number.isSafeInteger(team.penalties + scoring.wrongPenalty))) throw new Error('Resulting score is outside the supported range.');
      if (newlyAccepted) {
        if (state.firstAccepted[challengeKey] == null) state.firstAccepted[challengeKey] = at;
        state.awarded[awardKey] = true; team.solved += 1;
      } else if (penalizedVerdict) team.penalties += scoring.wrongPenalty;
      team.submissions += 1; team.points += amount;
      const publicSummary = Array.isArray(publicTests)
        ? publicTests.map((test) => ({ name: String(test?.name ?? 'Public test'), passed: Boolean(test?.passed) }))
        : null;
      const hiddenSummary = hiddenTests && Number.isSafeInteger(hiddenTests.passed) && Number.isSafeInteger(hiddenTests.total) &&
        hiddenTests.passed >= 0 && hiddenTests.total >= hiddenTests.passed
        ? { passed: hiddenTests.passed, total: hiddenTests.total }
        : null;
      const record = {
        id: `SUB-${++serial}`, time: new Date(at).toISOString(), teamId, teamName: String(teamName || team.name || ''), challengeId,
        challengeTitle: String(challengeTitle || ''), phase, stage: typeof stage === 'string' && stage ? stage : null,
        matchId: typeof matchId === 'string' && matchId ? matchId : null, verdict, amount, before, after: team.points,
        language: String(language), code: String(code), duration: Number.isFinite(duration) ? duration : null,
        memory: Number.isFinite(memory) ? memory : null, publicTests: publicSummary, hiddenTests: hiddenSummary,
        passed: nonnegativeInteger(passed) ? passed : null, total: nonnegativeInteger(total) ? total : null, simulated: true,
      };
      state.submissions.unshift(record);
      if (amount !== 0) {
        const { code: _code, publicTests: _publicTests, hiddenTests: _hiddenTests, passed: _passed, total: _total, stage: _stage, matchId: _matchId, teamName: _teamName, challengeTitle: _challengeTitle, ...transaction } = record;
        state.transactions.unshift({ ...transaction, actor, type: verdict === 'accepted' ? 'award' : 'penalty' });
      }
      audit('Simulated submission', challengeId, before, team.points, verdict);
      return clone(record);
    },
  };
  for (const [name, method] of Object.entries(adapter)) {
    if (['snapshot', 'subscribe', 'allowed', 'refreshScores'].includes(name)) continue;
    adapter[name] = function (...args) {
      const persistent = storage && ['adjust', 'recordVerdict', 'confirmPhaseOneRankings', 'recordTeamAudit'].includes(name);
      const persistContext = storage && ['transition', 'announce', 'setParticipantMusicMuted', 'setPracticeEnabled', 'addWave', 'renameWave', 'moveWave', 'removeWave', 'unlockWave'].includes(name);
      if (persistent && storage.getItem(storageKey) !== stored) throw new Error('Local standings changed in another tab. Refresh and try again.');
      if (persistContext && storage.getItem(contextKey) !== contextStored) throw new Error('Competition context changed in another tab. Refresh and try again.');
      const previous = persistent || persistContext ? clone(state) : null;
      const previousSerial = serial;
      let result;
      try {
        result = method.apply(adapter, args);
        if (persistent) {
          const raw = JSON.stringify({ teams: state.teams, transactions: state.transactions, submissions: state.submissions, activity: state.activity.filter((entry) => !isContextActivity(entry)), firstAccepted: state.firstAccepted, awarded: state.awarded, confirmedPhaseOneRankings: state.confirmedPhaseOneRankings, serial });
          storage.setItem(storageKey, raw);
          stored = raw;
        }
        if (persistContext) {
          const raw = JSON.stringify({ phase: state.phase, phaseOneClock: state.phaseOneClock, participantOpeningAt: state.participantOpeningAt, participantMusicMuted: state.participantMusicMuted, practiceEnabled: state.practiceEnabled, announcement: state.announcement, waves: state.waves, activity: state.activity.filter(isContextActivity), serial });
          storage.setItem(contextKey, raw);
          contextStored = raw;
        }
      } catch (error) {
        if (previous) { state = previous; serial = previousSerial; }
        throw error;
      }
      listeners.forEach((listener) => listener());
      return result;
    };
  }
  return adapter;
}

import { pausedBetween, rewardAt } from '../../arena-editor/scoring.js';
import { submitSolution } from '../../arena-editor/simulation.js';
import { assignedStageChallenges, MOCK_MATCH_INTRO_SECONDS, TOURNAMENT_STAGES } from '../tournament/tournamentSchedule.js';
import { resolveWave } from '../challenges/waveAssignment.js';
import { mockCompetition } from '../../arena-editor/mockConfig.js';
import { officialPhaseOneOrder, OFFICIAL_RANKING_VERSION } from '../../leaderboard-c-ode/sharedStandings.js';
import { knockoutMatchScores } from '../tournament/knockoutMatchScores.js';
import { suddenDeathContext, suddenDeathOpen, SUDDEN_DEATH_SCORING } from '../tournament/suddenDeath.js';

// Development-only state. This is not an authorization or scoring boundary.
const transitions = {
  preparation: { startPhaseOne: 'phase-one' },
  waiting: {},
  opening: {},
  'opening-complete': {},
  'phase-one': { pause: 'phase-one-paused', endPhaseOne: 'phase-one-ended' },
  'phase-one-paused': { resume: 'phase-one', endPhaseOne: 'phase-one-ended' },
  'phase-one-ended': { beginKnockout: 'knockout' },
  knockout: { endCompetition: 'completed' },
  completed: {},
};
export const TRANSITION_LABELS = {
  startPhaseOne: 'Start Phase One',
  pause: 'Pause Phase One', resume: 'Resume Phase One',
  endPhaseOne: 'End Phase One', beginKnockout: 'Transition to knockout',
  endCompetition: 'End competition',
};
const penalized = new Set(['wrong-answer', 'compilation-error', 'runtime-error', 'time-limit-exceeded', 'memory-limit-exceeded']);
const clone = (value) => structuredClone(value);
const contextActions = new Set(['Competition transition', 'Participant music', 'Create wave', 'Rename wave', 'Reorder wave', 'Delete wave', 'Unlock wave']);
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

export function createCompetitionMock({ teams = [], now = () => Date.now(), actor = 'Preview administrator', tournament = null, demoTournament = null, resetTournament = null, resetDrafts = () => {}, getChallenges = () => [], getEligibleTeamIds = () => teams.filter((team) => team.account !== 'Disabled').map((team) => team.id), storage = null, storageKey = 'code-competition-scores-v1', contextStorageKey = 'code-competition-context-v1', tournamentMode = 'demo', random = Math.random, competitionId = 'competition', judgeSubmission = submitSolution } = {}) {
  // The server passes `judgeSubmission: null`: only the real judge may settle.
  const simulated = Boolean(judgeSubmission);
  let state = {
    phase: 'preparation', phaseOneDurationMinutes: 120, phaseOneClock: null, participantOpeningAt: null, participantMusicMuted: true, scoring: null, profiles: [],
    tournamentMode, competitionId, confirmedPhaseOneRankings: null, phaseOneDraws: [], presentation: { kind: null, completed: false, stageIndex: null, audioMuted: false, program: null, matchId: null, black: false, ceremonyStage: 'standby', sequence: 0, ready: true },
    teams: teams.map(({ id, name, points, solved, submissions }) => ({ id, name, active: true, points: Number.isSafeInteger(points) ? points : 0, solved: Number.isSafeInteger(solved) ? solved : 0, submissions: Number.isSafeInteger(submissions) ? submissions : 0, penalties: 0 })),
    waves: [], transactions: [], submissions: [], pendingSubmissions: [], firstAccepted: {}, awarded: {}, activity: [],
  };
  let serial = 0;
    let stored = null;
  let reconciliationDirty = false;
  let contextStored = null;
  const contextKey = contextStorageKey;
  const loadContext = () => {
    if (!storage) return;
    const raw = storage.getItem(contextKey);
    if (raw === contextStored) return;
    const data = raw === null ? { phase: 'preparation', waves: [] } : JSON.parse(raw);
    if (!Object.hasOwn(transitions, data.phase) || !Array.isArray(data.waves)) throw new Error('Invalid local competition context.');
    state.phase = data.phase;
    state.participantOpeningAt = data.participantOpeningAt ?? null;
    state.participantMusicMuted = data.participantMusicMuted ?? true;
    if (raw === null || Array.isArray(data.activity)) {
      state.activity = newestActivity([...state.activity.filter((entry) => !isContextActivity(entry)), ...(data.activity ?? [])]);
    }
    state.phaseOneClock = data.phaseOneClock ?? null;
    state.phaseOneDurationMinutes = Number.isSafeInteger(data.phaseOneDurationMinutes) && data.phaseOneDurationMinutes > 0 ? data.phaseOneDurationMinutes : 120;
    state.competitionId = data.competitionId ?? competitionId;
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
    reconciliationDirty = false;
    state.pendingSubmissions = (data.pendingSubmissions ?? []).map((item) => {
      if (Number.isSafeInteger(item.acceptanceSequence) && Number.isFinite(item.at) &&
          (item.judged || (Array.isArray(item.problem?.publicTests) && item.scoring && typeof item.code === 'string' && item.language))) return item;
      if (item.status !== 'requires-reconciliation') reconciliationDirty = true;
      return { ...item, status: 'requires-reconciliation' };
    });
    state.firstAccepted = data.firstAccepted || {};
    state.awarded = data.awarded || {};
    state.confirmedPhaseOneRankings = data.confirmedPhaseOneRankings ?? null;
    state.phaseOneDraws = data.phaseOneDraws ?? [];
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
  const matchContext = (id) => {
    const schedule = tournament?.snapshot();
    const index = TOURNAMENT_STAGES.findIndex((stage) => stage.matches.includes(id));
    const session = schedule?.sessions.find((item) => item.index === index);
    const match = schedule?.bracket && [...schedule.bracket.upper, ...schedule.bracket.lower]
      .flatMap((round) => round.matches).find((item) => item.id === id);
    if (index < 0 || !session || !match?.home?.team || !match?.away?.team) throw new Error('Match or stage is unavailable.');
    return { match, session, index };
  };
  const listeners = new Set();
  const adapter = {
    matchScores(id) {
      const { match, session, index } = matchContext(id);
      const participants = [match.home.team.id, match.away.team.id];
      for (const record of state.transactions) {
        if (record.phase !== 'knockout' || !['award', 'penalty'].includes(record.type) || !participants.includes(record.teamId)) continue;
        if (!record.matchId && session.challengeIds.includes(record.challengeId)) throw new Error('An official transaction is missing its match reference.');
        if (record.matchId === id && Number.isInteger(record.stageIndex) && record.stageIndex !== index) throw new Error('An official transaction has an invalid stage reference.');
      }
      return knockoutMatchScores({ match, session, transactions: state.transactions });
    },
    adjustMatch(id, teamId, amount, reason) {
      const { match, session, index } = matchContext(id);
      if (match.status === 'finished' || session.status === 'ended' || session.index !== tournament.snapshot().sessions.at(-1)?.index) throw new Error('Only the current unconfirmed match before stage closure can be adjusted.');
      if (![match.home.team.id, match.away.team.id].includes(teamId)) throw new Error('Team does not participate in this match.');
      if (!Number.isSafeInteger(amount) || amount === 0 || typeof reason !== 'string' || !reason.trim()) throw new Error('Enter a non-zero whole number and a reason.');
      const scores = adapter.matchScores(id);
      const before = scores[match.home.team.id === teamId ? 0 : 1];
      if (!Number.isSafeInteger(before + amount)) throw new Error('Resulting match score is outside the supported range.');
      const record = { id: `TX-${++serial}`, time: stamp(), actor, teamId, matchId: id, stageIndex: index, phase: 'knockout', amount, reason: reason.trim(), type: 'match-adjustment' };
      state.transactions.unshift(record);
      audit('Match score adjustment', id, before, before + amount, record.reason);
      return clone(record);
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refreshScores() { loadScores(); loadContext(); listeners.forEach((listener) => listener()); },
    // Retained as non-UI compatibility no-ops for older lifecycle callers.
    announce() {},
    setPracticeEnabled() {},
    confirmPhaseOneRankings({ reconfirmLegacy = false } = {}) {
      const existing = state.confirmedPhaseOneRankings;
      const eligibleCount = getEligibleTeamIds().length;
      const stale = !Array.isArray(existing) || existing.length !== eligibleCount ||
        existing.some((entry) => entry.rankingVersion !== OFFICIAL_RANKING_VERSION);
      if (existing && (!reconfirmLegacy || !stale)) {
        throw new Error('Rankings are already confirmed.');
      }
      if (state.phase !== 'phase-one-ended' && !(reconfirmLegacy && existing && stale && state.phase === 'knockout')) throw new Error('End Phase One before confirming rankings.');
      if (reconfirmLegacy && (!existing || tournament?.snapshot().bracket)) throw new Error('Existing rankings can only be re-confirmed before generating the shared bracket.');
      if (state.pendingSubmissions.some((entry) => entry.phase === 'phase-one')) throw new Error('Wait for pending Phase One submissions before confirming rankings.');
      const previous = clone(existing);
      const eligible = new Set(getEligibleTeamIds());
      const { order, draws } = officialPhaseOneOrder(state.teams.filter((team) => eligible.has(team.id)), state.submissions, random);
      state.confirmedPhaseOneRankings = order;
      state.phaseOneDraws = draws;
      audit(reconfirmLegacy ? 'Reconfirm Phase One rankings' : 'Confirm Phase One rankings', 'competition', previous, clone(order));
      for (const draw of draws) audit('Official Phase One draw', 'competition', draw.teamIds, { startRank: draw.startRank, order: draw.order });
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
      if (kind === 'opening') throw new Error('The projector opening is independent of competition start.');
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
        // Projector opening scenes never change the shared competition phase.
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
      const config = snapshot?.configs[index] || {};
      const duration = snapshot?.knockoutRoundDurationMinutes;
      if (state.phase !== 'knockout' || !duration) throw new Error('Choose a shared Knockout Round Duration in Competition Control before starting a stage.');
      const challengeIds = assignedStageChallenges(index, challenges, config).map((challenge) => challenge.id);
      const countdownSeconds = shared || state.tournamentMode === 'shared' ? MOCK_MATCH_INTRO_SECONDS : 0;
      schedule.startStage(index, { countdownSeconds, durationSeconds: duration * 60, challengeIds }, challenges);
      if (!shared) state.presentation = { ...state.presentation, kind: null, completed: false, stageIndex: null, ready: true };
    },
    pauseTournamentStage(shared = false) { (shared ? tournament : activeTournament()).pauseStage(); },
    startSuddenDeath(challengeId) {
      if (state.phase !== 'knockout') throw new Error('Sudden Death is available only during Knockout.');
      const challenge = getChallenges().find((item) => item.id === challengeId);
      tournament.startSuddenDeath(challenge);
    },
    pauseSuddenDeath() { tournament.pauseSuddenDeath(); },
    resumeSuddenDeath() { tournament.resumeSuddenDeath(); },
    resumeTournamentStage(shared = false) { (shared ? tournament : activeTournament()).resumeStage(); },
    endTournamentStage(shared = false, expectedExpiryIndex = null) {
      const schedule = shared ? tournament : activeTournament();
      if (expectedExpiryIndex !== null) {
        const session = schedule?.snapshot().sessions.at(-1);
        if (!session || session.index !== expectedExpiryIndex || session.status !== 'running' || now() < session.endsAt) return;
      }
      schedule.endStage();
    },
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
      const next = transitions[state.phase]?.[action];
      if (!next) throw new Error('This transition is not available in the current state.');
      if (action === 'endCompetition' && (shared || state.tournamentMode === 'shared') && !canFinishCompetition((shared ? tournament : activeTournament())?.snapshot())) {
        throw new Error('Confirm all tournament results and final placements before finishing.');
      }
      if (action === 'startPhaseOne') state.participantOpeningAt = null;
      const clock = state.phaseOneClock;
      if (action === 'pause' && clock?.endsAt <= now()) throw new Error('Phase One has expired.');
      if (action === 'resume' && clock?.remainingMs <= 0) throw new Error('Phase One has expired.');
      if (action === 'startPhaseOne') {
        const durationMs = state.phaseOneDurationMinutes * 60 * 1000;
        state.phaseOneClock = { durationMs, endsAt: now() + durationMs, remainingMs: null };
        const firstWave = state.waves.find((wave) => getChallenges().some((challenge) =>
          challenge.status === 'published' && challenge.phase !== 'knockout' && resolveWave(challenge, state.waves).wave?.id === wave.id));
        if (firstWave && !firstWave.unlocked) {
          firstWave.unlocked = true;
          audit('Unlock wave', firstWave.id, 'locked', 'unlocked automatically at Phase One start');
        }
      } else if (action === 'pause' && clock) {
        state.phaseOneClock = { ...clock, endsAt: null, remainingMs: Math.max(0, clock.endsAt - now()) };
        state.phaseOneClock.pausedAt = now();
      } else if (action === 'resume' && clock) {
        const pausedMs = Math.max(0, now() - (clock.pausedAt ?? now()));
        state.phaseOneClock = { ...clock, endsAt: now() + clock.remainingMs, remainingMs: null,
          pausedDurationMs: (clock.pausedDurationMs ?? 0) + pausedMs,
          pauses: [...(clock.pauses ?? []), { at: clock.pausedAt ?? now(), durationMs: pausedMs }] };
        delete state.phaseOneClock.pausedAt;
      } else if (action === 'endPhaseOne') {
        state.phaseOneClock = null;
      }
      const previous = state.phase; state.phase = next;
      audit('Competition transition', 'competition', previous, next);
      return clone(state);
    },
    setParticipantMusicMuted(muted) {
      const previous = state.participantMusicMuted;
      state.participantMusicMuted = Boolean(muted);
      audit('Participant music', 'competition', previous, state.participantMusicMuted);
    },
    resetCompetition() {
      const preservedTeams = state.teams.map(({ id, name, active }) => ({ id, name, active: active !== false, points: 0, solved: 0, submissions: 0, penalties: 0 }));
      state.phase = 'preparation';
      state.phaseOneClock = null;
      state.participantOpeningAt = null;
      state.teams = preservedTeams;
      state.transactions = [];
      state.submissions = [];
      state.pendingSubmissions = [];
      state.firstAccepted = {};
      state.awarded = {};
      state.confirmedPhaseOneRankings = null;
      state.phaseOneDraws = [];
      state.presentation = { ...state.presentation, kind: null, completed: false, stageIndex: null, program: null, matchId: null, black: false, ceremonyStage: 'standby', ready: true, sequence: (state.presentation.sequence || 0) + 1 };
      state.waves = state.waves.map((wave) => ({ ...wave, unlocked: false }));
      resetTournament?.();
      resetDrafts();
      audit('Reset competition', 'competition', null, 'Preparation; progress erased; definitions and configuration preserved.');
    },
    setPhaseOneDuration(hours, minutes) {
      if (state.phase !== 'preparation') throw new Error('Phase One duration can only be changed before Phase One starts.');
      if (!Number.isSafeInteger(hours) || hours < 0 || !Number.isSafeInteger(minutes) || minutes < 0 || minutes > 59 || (hours === 0 && minutes === 0)) {
        throw new Error('Enter a positive Phase One duration in hours and minutes.');
      }
      state.phaseOneDurationMinutes = hours * 60 + minutes;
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
      if (state.phase !== 'phase-one' || state.phaseOneClock?.endsAt <= now()) throw new Error('Waves can only unlock during Phase One.');
      const wave = state.waves.find((item) => item.id === id);
      if (!wave || wave.unlocked) throw new Error('Wave is unavailable or already unlocked.');
      wave.unlocked = true; audit('Unlock wave', wave.id, 'locked', 'unlocked');
    },
    acceptSubmission({ id, teamId, challengeId, phase, matchId = null, attemptId = null, at = now(), code, language, customInput, context }) {
      const session = tournament?.snapshot().sessions.at(-1);
      const pendingRequest = state.pendingSubmissions.some((entry) => entry.id === id &&
        entry.teamId === teamId && entry.challengeId === challengeId && entry.matchId === matchId && entry.at === at);
      const completedRequest = state.submissions.some((entry) => entry.requestId === id &&
        entry.teamId === teamId && entry.challengeId === challengeId && entry.matchId === matchId && entry.at === at);
      const normalWindowOpen = phase === 'knockout' && session?.status === 'running' &&
        at >= session.matchStart && (now() < session.endsAt || pendingRequest || completedRequest) && at < session.endsAt &&
        session.challengeIds.includes(challengeId);
      const phaseAllowed = state.phase === 'knockout';
      const death = phase === 'sudden-death' ? suddenDeathContext(tournament?.snapshot(), teamId, matchId) : null;
      const deathAllowed = phaseAllowed && death && death.matchId === matchId && death.attempt.id === attemptId &&
        getEligibleTeamIds().includes(teamId) &&
        death.attempt.challengeId === challengeId && suddenDeathOpen(death, now()) &&
        at >= death.attempt.matchStart && at < death.attempt.endsAt;
      if (!id || !teamId || !challengeId || !Number.isFinite(at) || (at > now() && !pendingRequest && !completedRequest) ||
          (phase === 'phase-one'
             ? state.phase !== 'phase-one' || now() >= state.phaseOneClock?.endsAt || at >= state.phaseOneClock?.endsAt
             : phase === 'sudden-death' ? !deathAllowed
             : phase !== 'knockout' || !phaseAllowed || !normalWindowOpen ||
               !TOURNAMENT_STAGES[session.index].matches.includes(matchId) ||
              ![...tournament.snapshot().bracket.upper, ...tournament.snapshot().bracket.lower]
                .flatMap((round) => round.matches).some((match) => match.id === matchId &&
                  [match.home.team?.id, match.away.team?.id].includes(teamId)))) {
        throw new Error('Official submissions are closed for this stage.');
      }
      if (state.pendingSubmissions.some((entry) => entry.id === id) || state.submissions.some((entry) => entry.requestId === id)) return;
      getTeam(teamId);
      const completeInputs = typeof code === 'string' && typeof language === 'string' && language.length > 0;
      if (context) {
        validateScoring(context.scoring);
        if (!completeInputs || !Array.isArray(context.problem?.publicTests)) throw new Error('Missing judge inputs.');
      }
      state.pendingSubmissions.push({ id, teamId, challengeId, phase, matchId, attemptId,
        stageIndex: ['knockout', 'sudden-death'].includes(phase) ? session.index : null, at,
        // Phase One drops its clock when it ends, but accepted work settles later.
        ...(phase === 'phase-one' && state.phaseOneClock?.pauses ? { pauses: clone(state.phaseOneClock.pauses) } : {}),
        ...(context ? clone({ problem: context.problem, scoring: context.scoring, stage: context.stage,
          teamName: context.teamName, challengeTitle: context.challengeTitle }) : {}),
        ...(phase === 'sudden-death' ? { scoring: { ...SUDDEN_DEATH_SCORING } } : {}),
        acceptanceSequence: ++serial, status: completeInputs ? 'pending' : 'requires-reconciliation',
        ...(typeof code === 'string' ? { code } : {}), ...(typeof language === 'string' ? { language } : {}),
        ...(customInput !== undefined ? { customInput } : {}) });
    },
    needsRecovery: () => reconciliationDirty || (simulated && state.pendingSubmissions.some((item) =>
      item.problem && item.status === 'pending')),
    recoverSubmissions() {
      for (const pending of [...state.pendingSubmissions].sort((a, b) => a.acceptanceSequence - b.acceptanceSequence)) {
        if (pending.status === 'requires-reconciliation' || pending.judged) continue;
        if (pending.problem && pending.scoring) judge(pending);
      }
      drain();
    },
    finishSubmission(id, submission) {
      const pending = state.pendingSubmissions.find((entry) => entry.id === id);
      if (!pending) {
        const previous = state.submissions.find((entry) => entry.requestId === id);
        if (previous) return clone(previous);
        throw new Error('Submission was not accepted for judging.');
      }
      if (!submission && pending.problem && pending.status !== 'requires-reconciliation') {
        judge(pending);
      } else {
        if (!submission || pending.teamId !== submission.teamId || pending.challengeId !== submission.challengeId ||
            pending.phase !== submission.phase) throw new Error('Submission identity changed during judging.');
        if ((pending.code !== undefined && pending.code !== submission.code) ||
            (pending.language !== undefined && pending.language !== submission.language)) throw new Error('Submission inputs changed during judging.');
        if (['knockout', 'sudden-death'].includes(pending.phase) && (pending.matchId !== submission.matchId ||
             pending.stageIndex !== tournament?.snapshot().sessions.at(-1)?.index)) throw new Error('Submission stage changed during judging.');
        if (pending.phase === 'sudden-death' && pending.attemptId !== submission.attemptId) throw new Error('Sudden Death attempt changed during judging.');
        if (!Number.isSafeInteger(pending.acceptanceSequence) || !Number.isFinite(pending.at) || submission.practice) throw new Error('Submission requires reconciliation.');
        validateScoring(submission.scoring);
        pending.judged ??= clone(submission);
        pending.status = 'judged';
      }
      drain();
      return clone(state.submissions.find((entry) => entry.requestId === id) ?? { status: 'pending', requestId: id });
    },
    // Simulation-only integration point for future judging events.
    recordVerdict({ teamId, challengeId, phase, verdict, scoring, language = '', code = '', stderr, customInput, stageIndex, duration = null, memory = null, publicTests = null, hiddenTests = null, passed = null, total = null, stage = null, matchId = null, attemptId = null, teamName = '', challengeTitle = '', practice = false, at = now(), requestId = null, pauses = null }) {
      const team = getTeam(teamId);
      if (requestId && state.submissions.some((entry) => entry.requestId === requestId)) return clone(state.submissions.find((entry) => entry.requestId === requestId));
      const suddenDeath = phase === 'sudden-death';
      if (suddenDeath && !practice && !state.pendingSubmissions.some((entry) =>
        entry.id === requestId && entry.phase === phase && entry.teamId === teamId &&
        entry.matchId === matchId && entry.attemptId === attemptId && entry.challengeId === challengeId && entry.at === at)) {
        throw new Error('Sudden Death requires an officially accepted request.');
      }
      if (phase === 'phase-one' && !practice && (state.phase === 'phase-one-ended'
        ? !state.pendingSubmissions.some((entry) => entry.id === requestId && entry.at === at)
        : state.phaseOneClock && (state.phase !== 'phase-one' || at >= state.phaseOneClock.endsAt ||
          now() >= state.phaseOneClock.endsAt && !state.pendingSubmissions.some((entry) => entry.id === requestId)))) {
        throw new Error('Phase One is closed to new submissions.');
      }
      if (phase === 'knockout' && !practice && tournament?.snapshot().sessions.length) {
        const session = tournament.snapshot().sessions.at(-1);
        const pending = state.pendingSubmissions.find((entry) => entry.id === requestId && entry.phase === phase &&
          entry.teamId === teamId && entry.challengeId === challengeId && entry.matchId === matchId && entry.at === at);
        if (!pending && (state.phase !== 'knockout' || session.status !== 'running' ||
            at < session.matchStart || at >= session.endsAt || now() >= session.endsAt)) {
          throw new Error('Official submissions are closed for this stage.');
        }
      }
      if (!team.active) throw new Error('This team is no longer active.');
      validateScoring(scoring);
      if (!challengeId || !phase || !Number.isFinite(at) || !Number.isFinite(new Date(at).getTime())) throw new Error('Challenge, scoring phase and valid timestamp are required.');
      if (!['accepted', ...penalized, 'internal-error'].includes(verdict)) throw new Error('Unknown verdict.');
      if (practice) return { amount: 0, practice: true };
      const decayMatchId = phase === 'knockout' ? matchId : null;
      if (phase === 'knockout' && !decayMatchId && verdict === 'accepted') throw new Error('A match ID is required for knockout challenge scoring.');
      const challengeKey = phase === 'knockout' && decayMatchId
        ? JSON.stringify([phase, state.competitionId, decayMatchId, challengeId])
        : JSON.stringify([phase, state.competitionId, challengeId]);
      const awardKey = phase === 'knockout'
        ? JSON.stringify([phase, decayMatchId, challengeId, teamId])
        : JSON.stringify([phase, challengeId, teamId]);
      const before = team.points;
      let amount = 0;
      const alreadyAwarded = state.awarded[awardKey] ||
        state.submissions.some((entry) => entry.teamId === teamId && entry.challengeId === challengeId &&
          entry.phase === phase && (phase !== 'knockout' || entry.matchId === decayMatchId) && entry.verdict === 'accepted') ||
        state.transactions.some((entry) => entry.teamId === teamId && entry.challengeId === challengeId &&
          entry.phase === phase && (phase !== 'knockout' || entry.matchId === decayMatchId) && entry.type === 'award');
      const newlyAccepted = !suddenDeath && verdict === 'accepted' && !alreadyAwarded;
      const session = phase === 'knockout' && decayMatchId ? tournament?.snapshot().sessions.at(-1) : null;
      const penalizedVerdict = !suddenDeath && penalized.has(verdict);
      if (newlyAccepted) {
        const firstAcceptedAt = state.firstAccepted[challengeKey] ?? null;
        const pausedDurationMs = pausedBetween(phase === 'knockout' ? session
          : state.phaseOneClock ?? (pauses && { pauses }), firstAcceptedAt, at);
        if (firstAcceptedAt !== null && at < firstAcceptedAt) throw new Error('Submission timestamp precedes the recorded first acceptance.');
        amount = rewardAt({ ...scoring, decayIntervalSeconds: scoring.decayInterval, firstAcceptedAt, pausedDurationMs }, at).points;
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
        ...(stderr !== undefined ? { stderr } : {}),
        ...(customInput !== undefined ? { customInput } : {}),
        ...(stageIndex != null ? { stageIndex } : {}),
        id: `SUB-${++serial}`, time: new Date(at).toISOString(), teamId, teamName: String(teamName || team.name || ''), challengeId,
        challengeTitle: String(challengeTitle || ''), phase, stage: typeof stage === 'string' && stage ? stage : null,
        matchId: typeof matchId === 'string' && matchId ? matchId : null, verdict, amount, before, after: team.points,
        ...(suddenDeath ? { attemptId } : {}),
        language: String(language), code: String(code), duration: Number.isFinite(duration) ? duration : null,
        memory: Number.isFinite(memory) ? memory : null, publicTests: publicSummary, hiddenTests: hiddenSummary,
         passed: nonnegativeInteger(passed) ? passed : null, total: nonnegativeInteger(total) ? total : null, requestId,
         ...(requestId && state.pendingSubmissions.find((entry) => entry.id === requestId)?.acceptanceSequence !== undefined
           ? { acceptanceSequence: state.pendingSubmissions.find((entry) => entry.id === requestId).acceptanceSequence } : {}),
         simulated,
      };
      state.submissions.unshift(record);
      if (amount !== 0) {
        const { code: _code, publicTests: _publicTests, hiddenTests: _hiddenTests, passed: _passed, total: _total, stage: _stage, teamName: _teamName, challengeTitle: _challengeTitle, ...transaction } = record;
        if (phase === 'knockout' && requestId) transaction.stageIndex = state.pendingSubmissions.find((entry) => entry.id === requestId)?.stageIndex;
        state.transactions.unshift({ ...transaction, actor, type: verdict === 'accepted' ? 'award' : 'penalty' });
      }
      audit(simulated ? 'Simulated submission' : 'Submission judged', challengeId, before, team.points, verdict);
      return clone(record);
    },
  };
  const applyVerdict = adapter.recordVerdict;
  adapter.recordVerdict = (submission) => {
    if (!submission.practice && state.pendingSubmissions.some((item) =>
      item.phase === submission.phase && item.challengeId === submission.challengeId)) {
      throw new Error('Settle accepted requests in order through finishSubmission.');
    }
    return applyVerdict(submission);
  };
  function judge(item) {
    if (item.judged || !simulated) return;
    const result = judgeSubmission(item);
    const publicTests = result.publicTests.map(({ name, passed }) => ({ name, passed }));
    const total = result.total - publicTests.length;
    item.judged = { ...result, publicTests, hiddenTests: total ? {
      total, passed: result.passed - publicTests.filter((test) => test.passed).length,
    } : null };
    item.status = 'judged';
  }
  function drain() {
    // The first solve clock is shared across all matches for this challenge.
    const blocked = new Set();
    const queue = [...state.pendingSubmissions].sort((a, b) => (a.acceptanceSequence ?? 0) - (b.acceptanceSequence ?? 0));
    for (const item of queue) {
      const key = item.phase === 'sudden-death'
        ? JSON.stringify([item.phase, item.attemptId, item.matchId])
        : JSON.stringify([item.phase, item.challengeId]);
      if (!item.judged || item.status === 'requires-reconciliation') blocked.add(key);
      if (blocked.has(key)) continue;
      if (item.phase === 'knockout' && item.stageIndex !== tournament?.snapshot().sessions.at(-1)?.index) {
        item.status = 'requires-reconciliation';
        blocked.add(key);
        continue;
      }
      applyVerdict({ ...item.judged, ...item, requestId: item.id, practice: false });
      state.pendingSubmissions.splice(state.pendingSubmissions.indexOf(item), 1);
    }
  }
  for (const [name, method] of Object.entries(adapter)) {
    if (['snapshot', 'subscribe', 'allowed', 'refreshScores', 'matchScores', 'needsRecovery'].includes(name)) continue;
    adapter[name] = function (...args) {
         const persistent = storage && ['adjust', 'adjustMatch', 'recordVerdict', 'acceptSubmission', 'finishSubmission', 'recoverSubmissions', 'confirmPhaseOneRankings', 'recordTeamAudit', 'resetCompetition'].includes(name);
        const persistContext = storage && ['transition', 'setParticipantMusicMuted', 'setPhaseOneDuration', 'resetCompetition', 'addWave', 'renameWave', 'moveWave', 'removeWave', 'unlockWave'].includes(name);
      if (persistent && storage.getItem(storageKey) !== stored) throw new Error('Local standings changed in another tab. Refresh and try again.');
      if (persistContext && storage.getItem(contextKey) !== contextStored) throw new Error('Competition context changed in another tab. Refresh and try again.');
      const previous = persistent || persistContext ? clone(state) : null;
      const previousSerial = serial;
      let result;
      try {
        result = method.apply(adapter, args);
        if (persistent) {
           const raw = JSON.stringify({ teams: state.teams, transactions: state.transactions, submissions: state.submissions, pendingSubmissions: state.pendingSubmissions, activity: state.activity.filter((entry) => !isContextActivity(entry)), firstAccepted: state.firstAccepted, awarded: state.awarded, confirmedPhaseOneRankings: state.confirmedPhaseOneRankings, phaseOneDraws: state.phaseOneDraws, serial });
          storage.setItem(storageKey, raw);
          stored = raw;
          reconciliationDirty = false;
        }
        if (persistContext) {
       const raw = JSON.stringify({ phase: state.phase, competitionId: state.competitionId, phaseOneDurationMinutes: state.phaseOneDurationMinutes, phaseOneClock: state.phaseOneClock, participantOpeningAt: state.participantOpeningAt, participantMusicMuted: state.participantMusicMuted, waves: state.waves, activity: state.activity.filter(isContextActivity), serial });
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

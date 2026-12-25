import { createMockTeamsAdapter } from './teams/mockTeamsAdapter.js';
import { createChallengeAdapter } from './challenges/challengeModel.js';
import { createTournamentSchedule } from './tournament/tournamentSchedule.js';
import { createCompetitionMock } from './competition/competitionMock.js';
import { lockSharedScores } from './competition/lockSharedScores.js';
import { mockCompetition } from '../arena-editor/mockConfig.js';
import { LIVE, SIMULATION } from '../../live/mode.js';
import { liveStorage, onLiveChange, remote } from '../../live/client.js';

// Development keeps everything in this browser. The published site (LIVE) uses
// the same rules as a read-only view of the server; every change is a command.
let storage = null;
if (SIMULATION) {
  try { storage = window.localStorage; storage.getItem('code-teams-preview-v1'); storage.getItem('code-competition-scores-v1'); } catch { storage = null; }
}
const unavailable = { getItem: () => null, setItem: () => { throw new Error('Local browser storage is unavailable.'); } };
let previewStorage = LIVE ? liveStorage : SIMULATION ? (storage || unavailable) : null;
export let mockStorageError = SIMULATION && !storage ? 'Local browser storage is unavailable. Changes cannot be saved.' : '';
let roster;
const rosterOptions = LIVE ? { initialTeams: [], live: true } : {};
try { roster = createMockTeamsAdapter({ storage: previewStorage, ...rosterOptions }); }
catch { mockStorageError = 'Local team data is unavailable or invalid. Changes cannot be saved.'; previewStorage = unavailable; roster = createMockTeamsAdapter({ storage: unavailable, ...rosterOptions }); }
export const teamsAdapter = LIVE ? remote(roster, 'teams') : roster;
export const simulationCredentials = SIMULATION ? {
  administrator: { url: '/settings?role=admin', username: 'admin', password: 'DEMO-ADMIN' },
  projector: { url: '/projector/login', username: 'projector', password: 'DEMO-PROJECTOR' },
  teams: teamsAdapter.list().map((team) => ({ id: team.id, name: team.name, url: `/waiting-room?role=team&team=${team.id}`, username: team.id.toLowerCase(), password: `DEMO-${team.id.slice(-4)}` })),
} : null;
export const simulationConfig = SIMULATION ? {
  rosterSize: teamsAdapter.list().length,
  phaseOneSeconds: mockCompetition.durationSeconds,
  stageDurationMinutes: 1,
  isolatedStoragePrefix: 'code-',
} : null;
let challengeStore;
try { challengeStore = createChallengeAdapter({
  publicStorage: previewStorage,
  privateStorage: previewStorage,
  legacyStorage: SIMULATION ? window.sessionStorage : null,
  getWaves: () => competition.snapshot().waves,
}); }
catch { mockStorageError = 'Local challenge data is unavailable or invalid. Changes cannot be saved.'; challengeStore = createChallengeAdapter({ publicStorage: unavailable }); }
export const challengesAdapter = LIVE ? remote(challengeStore, 'challenges') : challengeStore;
let schedule;
try { schedule = createTournamentSchedule({ storage: previewStorage, hasPendingStage: (index) => {
  competition?.refreshScores();
   return competition?.snapshot().pendingSubmissions.some((entry) => ['knockout', 'sudden-death'].includes(entry.phase) && (entry.stageIndex == null || entry.stageIndex === index));
} }); }
catch { mockStorageError = 'Local tournament data is unavailable or invalid. Changes cannot be saved.'; schedule = createTournamentSchedule({ storage: unavailable }); }
export const tournamentAdapter = LIVE ? remote(schedule, 'tournament') : schedule;
let demoSchedule;
try { demoSchedule = createTournamentSchedule({ storage: LIVE ? null : previewStorage, storageKey: 'code-tournament-demo-preview-v1' }); }
catch { mockStorageError = 'Local tournament demo data is unavailable or invalid. Changes cannot be saved.'; demoSchedule = createTournamentSchedule({ storage: unavailable, storageKey: 'code-tournament-demo-preview-v1' }); }
export const demoTournamentAdapter = demoSchedule;
let competition;
const resetCompetitionDrafts = () => {
  if (!SIMULATION || !storage) return;
  const keys = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith('code-arena:mock-team:') || key?.startsWith('code-arena:function:')) keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
};
try { competition = createCompetitionMock({ teams: teamsAdapter.list(), tournament: tournamentAdapter, demoTournament: demoTournamentAdapter, resetTournament: () => tournamentAdapter.resetCompetition(), resetDrafts: resetCompetitionDrafts, getChallenges: () => challengesAdapter.list(), getEligibleTeamIds: () => teamsAdapter.list().filter((team) => team.account === 'Enabled').map((team) => team.id), storage: previewStorage, tournamentMode: 'shared', ...(LIVE ? { judgeSubmission: null } : {}) }); }
catch { mockStorageError = 'Local standings are unavailable or invalid. Changes cannot be saved.'; competition = createCompetitionMock({ teams: teamsAdapter.list(), tournament: tournamentAdapter, demoTournament: demoTournamentAdapter, getEligibleTeamIds: () => teamsAdapter.list().filter((team) => team.account === 'Enabled').map((team) => team.id), storage: unavailable, tournamentMode: 'shared' }); }
export const competitionAdapter = LIVE ? remote(competition, 'competition') : SIMULATION
  ? lockSharedScores(competition, { locks: navigator.locks, refreshRoster: () => teamsAdapter.refresh(), refreshTournament: () => tournamentAdapter.refresh(), stageSchedule: tournamentAdapter })
  : competition;
// Every open preview tab may notice expiry; the browser lock serializes the
// existing transition and the refreshed shared context makes it idempotent.
if (SIMULATION && navigator.locks?.request) {
  const recover = () => {
    if (competitionAdapter.needsRecovery()) {
      competitionAdapter.recoverSubmissions().catch((error) => console.error('Submission recovery failed:', error));
    }
  };
  recover();
  window.addEventListener('pageshow', recover);
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === 'code-competition-scores-v1') queueMicrotask(() => {
      competitionAdapter.refreshScores();
      recover();
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { competitionAdapter.refreshScores(); recover(); }
  });
  const expire = () => {
    const current = competitionAdapter.snapshot();
    if (current.phase !== 'phase-one' || !Number.isFinite(current.phaseOneClock?.endsAt) ||
        Date.now() < current.phaseOneClock.endsAt) return;
    return navigator.locks.request('code-phase-one-expiry-v1', async () => {
    competitionAdapter.refreshScores();
    const snapshot = competitionAdapter.snapshot();
    if (snapshot.phase !== 'phase-one' || !Number.isFinite(snapshot.phaseOneClock?.endsAt) ||
        Date.now() < snapshot.phaseOneClock.endsAt) return;
    try { competitionAdapter.transition('endPhaseOne', { shared: true }); }
    catch (error) { console.error('Local Phase One expiration failed:', error); }
    });
  };
  void expire();
  window.setInterval(() => { void expire(); }, 500);
  const expireStage = () => {
    const current = tournamentAdapter.snapshot().sessions.at(-1);
    if (current?.suddenDeaths?.at(-1)) {
      const attempt = current.suddenDeaths.at(-1);
      if (attempt.status !== 'ended') return competitionAdapter.resumeSuddenDeathBarrier().catch((error) => console.error('Sudden Death requires attention:', error));
    }
    if (current?.status === 'ended' && ['CLOSING', 'SETTLING', 'READY_TO_FINALIZE'].includes(current.lifecycle)) {
      return competitionAdapter.resumeStageBarrier().catch((error) => console.error('Stage closure requires attention:', error));
    }
    if (competitionAdapter.snapshot().phase !== 'knockout' || current?.status !== 'running' ||
        Date.now() < current.endsAt) return;
    return competitionAdapter.endTournamentStage(true, current.index).catch((error) => {
      // Another tab may have ended the stage while this request waited.
      tournamentAdapter.refresh();
      if (tournamentAdapter.snapshot().sessions.at(-1)?.status !== 'ended') {
        console.error('Local stage expiration failed:', error);
      }
    });
  };
  void expireStage();
  window.setInterval(() => { void expireStage(); }, 500);
}
const syncRoster = () => competitionAdapter.syncTeams(teamsAdapter.list());
syncRoster();
teamsAdapter.subscribe(syncRoster);
const refreshSharedMock = (key) => {
  try {
    if (key === null || key === 'code-teams-preview-v1') teamsAdapter.refresh();
    if (key === null || key === 'code-competition-scores-v1') { competitionAdapter.refreshScores(); syncRoster(); }
    if (key === 'code-competition-context-v1') competitionAdapter.refreshScores();
    if (key === null || key === 'code-tournament-preview-v1') tournamentAdapter.refresh();
    if (key === null || key === 'code-tournament-demo-preview-v1') demoTournamentAdapter.refresh();
    if (key === null || key === 'code-challenge-public-preview-v1' || key === 'code-challenge-admin-session-v1') challengesAdapter.refresh();
  } catch (error) { console.error('Local mock synchronization failed:', error); }
};
if (LIVE) onLiveChange((keys) => keys.forEach(refreshSharedMock));
if (SIMULATION) {
  window.addEventListener('storage', (event) => refreshSharedMock(event.key));
  window.addEventListener('pageshow', () => refreshSharedMock(null));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshSharedMock(null);
  });
}

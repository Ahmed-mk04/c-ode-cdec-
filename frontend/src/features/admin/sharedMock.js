import { createMockTeamsAdapter } from './teams/mockTeamsAdapter.js';
import { createChallengeAdapter } from './challenges/challengeModel.js';
import { createTournamentSchedule } from './tournament/tournamentSchedule.js';
import { createCompetitionMock } from './competition/competitionMock.js';
import { lockSharedScores } from './competition/lockSharedScores.js';

// Development only; production never persists this mock.
let storage = null;
if (import.meta.env.DEV) {
  try { storage = window.localStorage; storage.getItem('code-teams-preview-v1'); storage.getItem('code-competition-scores-v1'); } catch { storage = null; }
}
const unavailable = { getItem: () => null, setItem: () => { throw new Error('Local browser storage is unavailable.'); } };
let previewStorage = import.meta.env.DEV ? (storage || unavailable) : null;
export let mockStorageError = import.meta.env.DEV && !storage ? 'Local browser storage is unavailable. Changes cannot be saved.' : '';
let roster;
try { roster = createMockTeamsAdapter({ storage: previewStorage }); }
catch { mockStorageError = 'Local team data is unavailable or invalid. Changes cannot be saved.'; previewStorage = unavailable; roster = createMockTeamsAdapter({ storage: unavailable }); }
export const teamsAdapter = roster;
let challengeStore;
try { challengeStore = createChallengeAdapter({ publicStorage: previewStorage, privateStorage: import.meta.env.DEV ? window.sessionStorage : null, getWaves: () => competition.snapshot().waves }); }
catch { mockStorageError = 'Local challenge data is unavailable or invalid. Changes cannot be saved.'; challengeStore = createChallengeAdapter({ publicStorage: unavailable }); }
export const challengesAdapter = challengeStore;
let schedule;
try { schedule = createTournamentSchedule({ storage: previewStorage }); }
catch { mockStorageError = 'Local tournament data is unavailable or invalid. Changes cannot be saved.'; schedule = createTournamentSchedule({ storage: unavailable }); }
export const tournamentAdapter = schedule;
let demoSchedule;
try { demoSchedule = createTournamentSchedule({ storage: previewStorage, storageKey: 'code-tournament-demo-preview-v1' }); }
catch { mockStorageError = 'Local tournament demo data is unavailable or invalid. Changes cannot be saved.'; demoSchedule = createTournamentSchedule({ storage: unavailable, storageKey: 'code-tournament-demo-preview-v1' }); }
export const demoTournamentAdapter = demoSchedule;
let competition;
try { competition = createCompetitionMock({ teams: teamsAdapter.list(), tournament: tournamentAdapter, demoTournament: demoTournamentAdapter, storage: previewStorage, tournamentMode: 'shared' }); }
catch { mockStorageError = 'Local standings are unavailable or invalid. Changes cannot be saved.'; competition = createCompetitionMock({ teams: teamsAdapter.list(), tournament: tournamentAdapter, demoTournament: demoTournamentAdapter, storage: unavailable, tournamentMode: 'shared' }); }
export const competitionAdapter = import.meta.env.DEV
  ? lockSharedScores(competition, { locks: navigator.locks, refreshRoster: () => teamsAdapter.refresh() })
  : competition;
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
    if (key === null || key === 'code-challenge-public-preview-v1') challengesAdapter.refresh();
  } catch (error) { console.error('Local mock synchronization failed:', error); }
};
if (import.meta.env.DEV) {
  window.addEventListener('storage', (event) => refreshSharedMock(event.key));
  window.addEventListener('pageshow', () => refreshSharedMock(null));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshSharedMock(null);
  });
}

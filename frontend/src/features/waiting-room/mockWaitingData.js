import { DEFAULT_PERMISSIONS } from './waitingRoomModel';

export const TEAMS = [
  { id: 'cipher', name: 'Cipher Works', emblem: '/images/phase-leader/cipher-works.svg', terminal: 'PC-01' },
  { id: 'shadow', name: 'Shadow', emblem: '/images/battle-intro/shadow-crest.svg', terminal: 'PC-02' },
  { id: 'phantom', name: 'Phantom', emblem: '/images/battle-intro/phantom-crest.svg', terminal: 'PC-03' },
];

const CONTEXTS = {
  PRE_COMPETITION: { operationStatus: 'Standing by', detail: 'Official operations are not yet open.', items: [{ label: 'OPERATION STATUS', value: 'Standing by' }] },
  PHASE_TRANSITION: { operationStatus: 'Phase complete', detail: 'Next phase awaits command authorization.', items: [{ label: 'COMPLETED PHASE', value: 'Phase One' }, { label: 'UPCOMING PHASE', value: 'Knockout stage' }, { label: 'CONFIRMED RANK / SEED', value: '#03 / #03' }] },
  MATCH_WAITING: { operationStatus: 'Match preparation', detail: 'Match start is controlled by operation control.', items: [{ label: 'TOURNAMENT ROUND', value: 'Quarterfinal' }, { label: 'MATCH READINESS', value: 'Awaiting clearance' }] },
  COMPETITION_PAUSED: { operationStatus: 'Paused by command', detail: 'Your competition context is preserved.', items: [{ label: 'CURRENT PHASE', value: 'Phase One' }, { label: 'OPERATION STATUS', value: 'Paused by command' }] },
  AWAITING_OPPONENT: { operationStatus: 'Bracket pending', detail: 'The next assignment has not yet been confirmed.', items: [{ label: 'PREVIOUS RESULT', value: 'Won · Round of 16' }, { label: 'QUALIFICATION', value: 'Advanced' }, { label: 'UPCOMING ROUND', value: 'Quarterfinal' }] },
  ELIMINATED: { operationStatus: 'Competition concluded', detail: 'Official match access closed. Results are read-only.', items: [{ label: 'LAST MATCH', value: 'Lost · Third-place match' }, { label: 'FINAL PLACEMENT', value: '4th place' }, { label: 'COMPETITION RECORD', value: 'Read-only' }] },
  COMPETITION_FINISHED: { operationStatus: 'Operation complete', detail: 'Final standings and official record confirmed.', items: [{ label: 'FINAL PLACEMENT', value: '1st place' }, { label: 'OFFICIAL POINTS', value: '10,170 pts' }, { label: 'CHALLENGES SOLVED', value: '12' }] },
};

export const MOCK_ANNOUNCEMENTS = {
  PRE_COMPETITION: 'All teams, remain at your assigned terminal. Further instructions will be transmitted by operation control.',
  PHASE_TRANSITION: 'Phase One is complete. Confirmed results are available while the knockout stage is prepared.',
  MATCH_WAITING: 'Your match is being prepared. Await the official match-start authorization.',
  COMPETITION_PAUSED: 'Competition activity is paused. Your current operation context will be retained.',
  AWAITING_OPPONENT: 'Your result has been recorded. The next opponent will be announced when confirmed.',
  ELIMINATED: 'Your competition run is complete. Your results and team record remain available for review.',
  COMPETITION_FINISHED: 'The competition has concluded. Thank you for taking part; final results are available for review.',
};

export function buildMockWaitingRoom({ state, teamId, connection, connectedTeams, opponentAvailable, practice, announcement }) {
  const team = TEAMS.find((item) => item.id === teamId) || TEAMS[0];
  const opponent = TEAMS.find((item) => item.id !== team.id) || null;
  const context = CONTEXTS[state] || CONTEXTS.PRE_COMPETITION;
  return {
    state,
    connection,
    team,
    connectedTeams: Math.max(0, Math.min(16, Number(connectedTeams) || 0)),
    totalTeams: 16,
    context: {
      ...context,
      opponent: ['MATCH_WAITING', 'AWAITING_OPPONENT'].includes(state) && opponentAvailable ? opponent : null,
      showOpponent: ['MATCH_WAITING', 'AWAITING_OPPONENT'].includes(state),
      officialStartTime: null,
    },
    announcement: announcement.trim() || null,
    permissions: {
      ...DEFAULT_PERMISSIONS,
      accessPractice: practice,
      viewRankings: true,
      viewTeamInformation: true,
      viewCompetitionRules: true,
    },
  };
}

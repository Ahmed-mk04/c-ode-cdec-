// Presentation metadata only. Official permissions and state must eventually
// come from an authoritative service, never from these labels.
export const WAITING_STATES = {
  PRE_COMPETITION: { heading: 'AWAITING ORDERS', label: 'OPERATION STANDBY', message: 'Your team is on standby. Await further instructions from operation control.' },
  PHASE_TRANSITION: { heading: 'NEXT PHASE INCOMING', label: 'PHASE TRANSITION', message: 'The previous phase is complete. Stand by for the next authorized operation.' },
  MATCH_WAITING: { heading: 'PREPARING YOUR BATTLE', label: 'MATCH PREPARATION', message: 'Your match is being prepared. Await official clearance before entering the arena.' },
  COMPETITION_PAUSED: { heading: 'OPERATION PAUSED', label: 'COMMAND HOLD', message: 'Competition activity is temporarily on hold. Your current operation remains in place.' },
  AWAITING_OPPONENT: { heading: 'AWAITING NEXT OPPONENT', label: 'BRACKET UPDATE PENDING', message: 'Your previous match is complete. Await your next opponent and round assignment.' },
  ELIMINATED: { heading: 'INVESTIGATION TERMINATED', label: 'TEAM OPERATION CLOSED', message: 'Your competition run has ended. Your team record remains available for review.' },
  COMPETITION_FINISHED: { heading: 'CASE CLOSED', label: 'OPERATION COMPLETE', message: 'The competition has concluded. Your final team record is ready for review.' },
};

export const CONNECTION_STATES = {
  connected: 'Connected',
  connecting: 'Connecting',
  reconnecting: 'Reconnecting',
  disconnected: 'Disconnected',
};

// This shape is a UI contract, not an authorization mechanism. Default closed.
export const DEFAULT_PERMISSIONS = Object.freeze({
  viewOfficialChallenges: false,
  runOfficialCode: false,
  submitOfficialSolutions: false,
  accessPractice: false,
  viewRankings: false,
  viewTeamInformation: false,
  viewCompetitionRules: false,
});

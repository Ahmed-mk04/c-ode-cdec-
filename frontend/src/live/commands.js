// Administrator operations: the number is how many leading arguments travel.
// Everything else (challenge lists, other adapters…) is supplied by the server.
export const COMMANDS = {
  teams: { create: 1, update: 2, reassign: 2, setEnabled: 2, resetCredential: 2, terminate: 1, markDistributed: 1, remove: 1 },
  challenges: { save: 2, remove: 1, importChallenges: 2, publishDraftBatch: 0 },
  competition: {
    adjust: 4, adjustMatch: 4, confirmPhaseOneRankings: 1, recordTeamAudit: 4, resetCompetition: 0,
    transition: 1, setPhaseOneDuration: 2, setParticipantMusicMuted: 1,
    addWave: 1, renameWave: 2, moveWave: 2, removeWave: 1, unlockWave: 1,
    startTournamentStage: 0, pauseTournamentStage: 0, resumeTournamentStage: 0, endTournamentStage: 0,
    startSuddenDeath: 1, pauseSuddenDeath: 0, resumeSuddenDeath: 0,
  },
  tournament: { seed: 0, confirmResult: 2, setKnockoutRoundDuration: 2, setSuddenDeathDuration: 1 },
  rules: { saveDraft: 2, publish: 0 },
};

export const KEYS = {
  teams: 'code-teams-preview-v1',
  scores: 'code-competition-scores-v1',
  context: 'code-competition-context-v1',
  tournament: 'code-tournament-preview-v1',
  published: 'code-challenge-public-preview-v1',
  challenges: 'code-challenge-admin-session-v1',
  rules: 'code-rules-preview-v1',
};

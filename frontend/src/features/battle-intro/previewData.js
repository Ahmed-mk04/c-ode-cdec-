/**
 * Preview-only mock data for the BattleIntro cinematic.
 * Fictional teams, investigators and case identifiers — no backend involved.
 * Team data is intentionally kept separate from the presentation component.
 */

export const MATCH_PREVIEW = {
  matchId: '04',
  round: 'QUARTER FINAL',
  competition: 'C-ODE',
  duration: 10000,
};

export const TEAM_A_PREVIEW = {
  name: 'SHADOW',
  id: 'TM-041',
  fileNo: 'C-ODE-04-A',
  logo: '/images/battle-intro/shadow-crest.svg',
  evidence: 'EV-A041',
  biometric: 'MATCH 99.7%',
  members: [
    { name: 'Agent 01', role: 'Lead Investigator' },
    { name: 'Agent 02', role: 'Forensic Analyst' },
  ],
};

export const TEAM_B_PREVIEW = {
  name: 'PHANTOM',
  id: 'TM-042',
  fileNo: 'C-ODE-04-B',
  logo: '/images/battle-intro/phantom-crest.svg',
  evidence: 'EV-B041',
  biometric: 'MATCH 98.9%',
  members: [
    { name: 'Agent 03', role: 'Lead Investigator' },
    { name: 'Agent 04', role: 'Forensic Analyst' },
  ],
};

// Fictional preview data for the standalone My Team dossier (/preview/my-team).
// Future backend integration should map API data into the shape returned by
// buildMyTeamProfile(); no component reads the team definitions directly.

export const DEFAULT_PREVIEW_SELECTION = {
  teamId: 'cipher-works',
  scenarioId: 'knockout-upcoming',
};

const CASE_TITLES = [
  'The Vanishing Ledger',
  'North Docks Signal',
  'Glass Key Protocol',
  'The Hollow Alibi',
  'Red String Network',
  'Cipher in the Rain',
  'The Seventh Witness',
  'Midnight Supply Line',
  'Ghost Frequency',
  'The Unmarked Parcel',
  'Cold Trail',
  'Final Verdict',
];

const TEAM_DEFINITIONS = {
  'cipher-works': {
    id: 'cipher-works',
    name: 'Cipher Works',
    teamId: 'TM-0147',
    emblemCode: 'CW',
    emblem: '/images/phase-leader/cipher-works.svg',
    accent: '#F4E542',
    members: ['Maya Chen', 'Arjun Patel'],
    workstation: 'PC-01',
    seed: 3,
    totalChallenges: 12,
    casePoints: [850, 720, 940, 610, 800, 760, 880, 920, 950, 780, 860, 1100],
    phases: {
      phaseOne: {
        rank: 3,
        totalTeams: 16,
        points: 6480,
        solved: 8,
        submissions: 10,
        practice: { points: 340, submissions: 5 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'attempted', 'unopened', 'locked', 'locked'],
      },
      late: {
        rank: 2,
        totalTeams: 16,
        points: 9070,
        solved: 11,
        submissions: 11,
        practice: { points: 480, submissions: 7 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'locked'],
      },
      champion: {
        rank: 1,
        totalTeams: 16,
        points: 10170,
        solved: 12,
        submissions: 12,
        practice: { points: 480, submissions: 7 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved'],
      },
    },
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow',
    teamId: 'TM-0203',
    emblemCode: 'SH',
    emblem: '/images/battle-intro/shadow-crest.svg',
    accent: '#7CD9C1',
    members: ['Agent 01', 'Agent 02'],
    workstation: 'PC-02',
    seed: 2,
    totalChallenges: 12,
    casePoints: [860, 730, 920, 650, 810, 770, 890, 790, 700, 760, 820, 1040],
    phases: {
      phaseOne: {
        rank: 2,
        totalTeams: 16,
        points: 7120,
        solved: 9,
        submissions: 9,
        practice: { points: 275, submissions: 4 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'unopened', 'locked', 'locked'],
      },
      late: {
        rank: 2,
        totalTeams: 16,
        points: 8700,
        solved: 11,
        submissions: 11,
        practice: { points: 410, submissions: 6 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'locked'],
      },
      champion: {
        rank: 1,
        totalTeams: 16,
        points: 9740,
        solved: 12,
        submissions: 12,
        practice: { points: 410, submissions: 6 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved'],
      },
    },
  },
  phantom: {
    id: 'phantom',
    name: 'Phantom',
    teamId: 'TM-0311',
    emblemCode: 'PH',
    emblem: '/images/battle-intro/phantom-crest.svg',
    accent: '#FF9F91',
    members: ['Agent 03', 'Agent 04'],
    workstation: 'PC-03',
    seed: 6,
    totalChallenges: 12,
    casePoints: [780, 640, 850, 590, 720, 630, 810, 840, 880, 750, 830, 1050],
    phases: {
      phaseOne: {
        rank: 6,
        totalTeams: 16,
        points: 4210,
        solved: 6,
        submissions: 10,
        practice: { points: 190, submissions: 3 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'attempted', 'attempted', 'unopened', 'unopened', 'locked', 'locked'],
      },
      late: {
        rank: 5,
        totalTeams: 16,
        points: 5860,
        solved: 8,
        submissions: 10,
        practice: { points: 260, submissions: 4 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'attempted', 'unopened', 'unopened', 'locked'],
      },
      champion: {
        rank: 1,
        totalTeams: 16,
        points: 9370,
        solved: 12,
        submissions: 12,
        practice: { points: 260, submissions: 4 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved'],
      },
    },
  },
  'north-district': {
    id: 'north-district',
    name: 'North District Investigative Analysis Unit',
    teamId: 'TM-0428',
    emblemCode: 'ND',
    accent: '#90CAD8',
    members: ['Alexandra Montgomery-Vasquez', 'Christopher Beaumont-Singh'],
    workstation: 'PC-04',
    seed: 8,
    totalChallenges: 12,
    casePoints: [700, 690, 830, 570, 750, 640, 790, 820, 860, 720, 800, 1000],
    phases: {
      phaseOne: {
        rank: 8, totalTeams: 16, points: 2790, solved: 4, submissions: 8,
        practice: { points: 900, submissions: 14 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'attempted', 'attempted', 'unopened', 'unopened', 'unopened', 'unopened', 'locked', 'locked'],
      },
      late: {
        rank: 7, totalTeams: 16, points: 4180, solved: 6, submissions: 10,
        practice: { points: 1100, submissions: 18 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'attempted', 'attempted', 'unopened', 'unopened', 'unopened', 'locked'],
      },
      champion: {
        rank: 1, totalTeams: 16, points: 9170, solved: 12, submissions: 12,
        practice: { points: 1100, submissions: 18 },
        statuses: ['solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved', 'solved'],
      },
    },
  },
};

const OPPONENTS = {
  'Null Signal': { emblemCode: 'NS', accent: '#90CAD8' },
  'Byte Brigade': { emblemCode: 'BB', accent: '#E7C77E' },
  'Stack Trace': { emblemCode: 'ST', accent: '#7CD9C1' },
  Phantom: { emblemCode: 'PH', accent: '#FF9F91', emblem: '/images/battle-intro/phantom-crest.svg' },
  Shadow: { emblemCode: 'SH', accent: '#7CD9C1', emblem: '/images/battle-intro/shadow-crest.svg' },
  'Cipher Works': { emblemCode: 'CW', accent: '#F4E542', emblem: '/images/phase-leader/cipher-works.svg' },
};

const ATTEMPTS_BY_STATUS = {
  solved: 1,
  attempted: 2,
  unopened: 0,
};

function attemptsFor(status) {
  return ATTEMPTS_BY_STATUS[status] ?? 0;
}

function buildCases(team, phase) {
  if (!phase?.statuses) return [];
  return phase.statuses.map((status, index) => {
    const locked = status === 'locked';
    return {
      id: `${team.id}-case-${index + 1}`,
      caseNumber: `Case ${String(index + 1).padStart(2, '0')}`,
      // Sealed cases never carry their real title, points or attempt count
      // into the view model.
      title: locked ? 'Classified file' : CASE_TITLES[index],
      status,
      points: locked ? null : status === 'solved' ? team.casePoints[index] : 0,
      attempts: locked ? null : attemptsFor(status),
      mode: 'official',
    };
  });
}

function padSeed(seed) {
  return String(seed).padStart(2, '0');
}

function opponentFor(name, team) {
  if (!name) return null;
  const resolvedName = name === team.name ? 'Cipher Works' : name;
  if (resolvedName === team.name) return null;
  const meta = OPPONENTS[resolvedName] || {};
  return {
    id: resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: resolvedName,
    emblemCode: meta.emblemCode,
    accent: meta.accent || '#90CAD8',
    emblem: meta.emblem,
  };
}

function match(id, round, opponentName, team, result, score, note) {
  return {
    id,
    round,
    opponent: opponentFor(opponentName, team),
    result,
    score,
    note,
  };
}

const SCENARIO_DEFINITIONS = [
  {
    id: 'before-competition',
    label: 'Before competition',
    state: 'before-competition',
    phaseKey: 'zero',
    casesPhase: 'sealed',
    phaseLabel: 'PRE-COMPETITION',
    seedAvailable: false,
    status: {
      label: 'Standby',
      tone: 'neutral',
      note: 'Dossier verified. Awaiting the official Phase One briefing.',
    },
    tournament: () => ({
      hasBracket: false,
      currentRound: 'Not started',
      opponent: null,
      matchStatus: 'not-started',
      matchStatusLabel: 'Not scheduled',
      matchTone: 'neutral',
      scheduleLabel: 'Awaiting competition start',
      matchNote: 'Knockout fixtures are confirmed after Phase One results.',
      nextLabel: null,
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [],
      emptyTitle: 'Tournament not yet seeded',
      emptyText: 'Seed, opponent and match record will appear here once the knockout draw is confirmed.',
    }),
  },
  {
    id: 'phase-one',
    label: 'Phase One — Live',
    state: 'phase-one',
    phaseKey: 'phaseOne',
    casesPhase: 'phaseOne',
    phaseLabel: 'PHASE ONE // LIVE',
    seedAvailable: false,
    status: {
      label: 'Active // Phase One',
      tone: 'live',
      note: 'Preliminary casework is live. Official tally updates during the phase.',
    },
    tournament: () => ({
      hasBracket: false,
      currentRound: 'Not started',
      opponent: null,
      matchStatus: 'awaiting-phase',
      matchStatusLabel: 'Awaiting Phase One',
      matchTone: 'neutral',
      scheduleLabel: 'Knockout stage pending',
      matchNote: 'Seed and knockout fixtures unlock after Phase One closes.',
      nextLabel: null,
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [],
      emptyTitle: 'Knockout bracket pending',
      emptyText: 'Seed, opponent and match record unlock once Phase One results are confirmed.',
    }),
  },
  {
    id: 'between-phases',
    label: 'Between phases — Seeded',
    state: 'between-phases',
    phaseKey: 'phaseOne',
    casesPhase: 'phaseOne',
    phaseLabel: 'PHASE ONE // CONFIRMED',
    seedAvailable: true,
    status: {
      label: 'Qualified // Knockout',
      tone: 'success',
      note: 'Phase One results confirmed. Tournament seed is locked.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Round of 16',
      opponent: null,
      matchStatus: 'awaiting',
      matchStatusLabel: 'Awaiting opponent',
      matchTone: 'warning',
      scheduleLabel: 'Knockout draw pending',
      matchNote: `Seed #${padSeed(team.seed)} is confirmed. Opponent is assigned when the Round of 16 bracket is released.`,
      nextLabel: null,
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [],
    }),
  },
  {
    id: 'knockout-awaiting',
    label: 'Knockout — Awaiting opponent',
    state: 'knockout',
    phaseKey: 'late',
    casesPhase: 'late',
    phaseLabel: 'KNOCKOUT // LIVE',
    seedAvailable: true,
    status: {
      label: 'Active // Knockout',
      tone: 'live',
      note: 'Round of 16 cleared. Awaiting the next knockout opponent.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Quarterfinal',
      opponent: null,
      matchStatus: 'awaiting',
      matchStatusLabel: 'Awaiting opponent',
      matchTone: 'warning',
      scheduleLabel: 'Draw pending',
      matchNote: 'Round of 16 won. Quarterfinal opponent is pending the remaining bracket result.',
      nextLabel: null,
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced')],
    }),
  },
  {
    id: 'knockout-upcoming',
    label: 'Knockout — Upcoming match',
    state: 'knockout',
    phaseKey: 'late',
    casesPhase: 'late',
    phaseLabel: 'KNOCKOUT // LIVE',
    seedAvailable: true,
    status: {
      label: 'Active // Knockout',
      tone: 'live',
      note: 'Quarterfinal fixture confirmed. Match window opens on schedule.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Quarterfinal',
      opponent: opponentFor('Null Signal', team),
      matchStatus: 'upcoming',
      matchStatusLabel: 'Upcoming match',
      matchTone: 'info',
      scheduleLabel: 'Scheduled // 14:00 UTC',
      matchNote: 'Quarterfinal fixture confirmed. Winner advances to the semifinal.',
      nextLabel: null,
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced')],
    }),
  },
  {
    id: 'knockout-won',
    label: 'Knockout — Match won',
    state: 'knockout',
    phaseKey: 'late',
    casesPhase: 'late',
    phaseLabel: 'KNOCKOUT // LIVE',
    seedAvailable: true,
    status: {
      label: 'Active // Knockout',
      tone: 'live',
      note: 'Semifinal won. Advancing to the Grand Final.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Semifinal',
      opponent: opponentFor('Phantom', team),
      matchStatus: 'won',
      matchStatusLabel: 'Match won',
      matchTone: 'success',
      scheduleLabel: 'Semifinal // Final result',
      matchNote: 'Semifinal secured. Advancing to the Grand Final.',
      nextLabel: 'Next // Grand Final — opponent pending',
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [
        match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced'),
        match('qf', 'Quarterfinal', 'Null Signal', team, 'won', '4–2', 'Advanced'),
        match('sf', 'Semifinal', 'Phantom', team, 'won', '4–3', 'Final bound'),
      ],
    }),
  },
  {
    id: 'third-place-qualified',
    label: 'Knockout — Third-place qualified',
    state: 'knockout',
    phaseKey: 'late',
    casesPhase: 'late',
    phaseLabel: 'KNOCKOUT // THIRD PLACE',
    seedAvailable: true,
    status: {
      label: 'Third-place Match',
      tone: 'warning',
      note: 'Semifinal loss. The team competes for third place next.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Third-place Match',
      opponent: null,
      matchStatus: 'qualified-third',
      matchStatusLabel: 'Qualified for third-place match',
      matchTone: 'warning',
      scheduleLabel: 'Fixture pending',
      matchNote: 'Semifinal loss routes the team to the third-place match. Opponent awaits the second semifinal.',
      nextLabel: null,
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [
        match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced'),
        match('qf', 'Quarterfinal', 'Null Signal', team, 'won', '4–2', 'Advanced'),
        match('sf', 'Semifinal', 'Shadow', team, 'lost', '2–4', 'Third-place bound'),
      ],
    }),
  },
  {
    id: 'knockout-lost',
    label: 'Knockout — Match lost',
    state: 'knockout',
    phaseKey: 'late',
    casesPhase: 'late',
    phaseLabel: 'KNOCKOUT // LIVE',
    seedAvailable: true,
    status: {
      label: 'Active // Knockout',
      tone: 'warning',
      note: 'Quarterfinal lost. The next bracket assignment is pending.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Quarterfinal',
      opponent: opponentFor('Null Signal', team),
      matchStatus: 'lost',
      matchStatusLabel: 'Match lost',
      matchTone: 'danger',
      scheduleLabel: 'Quarterfinal // Final result',
      matchNote: 'Quarterfinal lost. The next bracket assignment is pending.',
      nextLabel: 'Next // Awaiting bracket assignment',
      finalPlacement: null,
      finalTone: 'neutral',
      matches: [
        match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced'),
        match('qf', 'Quarterfinal', 'Null Signal', team, 'lost', '2–4', 'Assignment pending'),
      ],
    }),
  },
  {
    id: 'eliminated',
    label: 'After elimination — 4th place',
    state: 'after-elimination',
    phaseKey: 'late',
    casesPhase: 'late',
    phaseLabel: 'AFTER ELIMINATION',
    seedAvailable: true,
    status: {
      label: 'Eliminated',
      tone: 'danger',
      note: 'Campaign closed in fourth place. Results and case history are read-only.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Third-place Match',
      opponent: opponentFor('Phantom', team),
      matchStatus: 'eliminated',
      matchStatusLabel: 'Eliminated',
      matchTone: 'danger',
      scheduleLabel: 'Third-place Match // Final',
      matchNote: 'Third-place match lost. Campaign closed; results are read-only.',
      nextLabel: null,
      finalPlacement: '4th place',
      finalTone: 'danger',
      matches: [
        match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced'),
        match('qf', 'Quarterfinal', 'Null Signal', team, 'won', '4–2', 'Advanced'),
        match('sf', 'Semifinal', 'Shadow', team, 'lost', '2–4', 'Third-place match'),
        match('third', 'Third-place Match', 'Phantom', team, 'lost', '2–4', 'Eliminated'),
      ],
    }),
  },
  {
    id: 'champion',
    label: 'After competition — Champion',
    state: 'after-competition',
    phaseKey: 'champion',
    casesPhase: 'champion',
    phaseLabel: 'FINAL RECORD',
    seedAvailable: true,
    status: {
      label: 'Champion',
      tone: 'champion',
      note: 'Grand Final won. Final season record confirmed.',
    },
    tournament: (team) => ({
      hasBracket: true,
      currentRound: 'Grand Final',
      opponent: opponentFor('Shadow', team),
      matchStatus: 'champion',
      matchStatusLabel: 'Champion',
      matchTone: 'champion',
      scheduleLabel: 'Grand Final // Final result',
      matchNote: 'Grand Final won. First place secured; season record complete.',
      nextLabel: null,
      finalPlacement: 'Champion // 1st place',
      finalTone: 'champion',
      matches: [
        match('r16', 'Round of 16', 'Byte Brigade', team, 'won', '4–1', 'Advanced'),
        match('qf', 'Quarterfinal', 'Null Signal', team, 'won', '4–2', 'Advanced'),
        match('sf', 'Semifinal', 'Phantom', team, 'won', '4–3', 'Final bound'),
        match('final', 'Grand Final', 'Shadow', team, 'won', '4–2', 'Champion'),
      ],
    }),
  },
];

const ZERO_PHASE = {
  rank: null,
  totalTeams: 16,
  points: 0,
  solved: 0,
  submissions: 0,
};

export const MY_TEAM_OPTIONS = Object.values(TEAM_DEFINITIONS).map(({ id, name }) => ({ id, name }));

export const MY_TEAM_SCENARIO_OPTIONS = SCENARIO_DEFINITIONS.map(({ id, label, state }) => ({
  id,
  label,
  state,
}));

/**
 * Solved challenges relative to currently unlocked official challenges.
 * Locked files are counted separately and never added to the denominator.
 */
export function calculateInvestigationProgress(cases = [], totalChallenges = cases.length) {
  const officialCases = Array.isArray(cases) ? cases.filter((item) => item.mode !== 'practice') : [];
  const unlocked = officialCases.filter((item) => ['solved', 'attempted', 'unopened'].includes(item.status)).length;
  const solved = Math.min(officialCases.filter((item) => item.status === 'solved').length, unlocked);
  const total = Math.max(Number(totalChallenges) || 0, officialCases.length);
  const percent = unlocked > 0 ? Math.round((solved / unlocked) * 100) : 0;
  return {
    solved,
    unlocked,
    locked: Math.max(0, total - unlocked),
    total,
    percent,
  };
}

export function parsePreviewSelection(search = '') {
  const params = new URLSearchParams(search);
  const requestedTeam = params.get('team');
  const requestedState = params.get('state');
  return {
    teamId: TEAM_DEFINITIONS[requestedTeam] ? requestedTeam : DEFAULT_PREVIEW_SELECTION.teamId,
    scenarioId: SCENARIO_DEFINITIONS.some((scenario) => scenario.id === requestedState)
      ? requestedState
      : DEFAULT_PREVIEW_SELECTION.scenarioId,
  };
}

/**
 * Clean view-model boundary for the My Team UI. A real backend adapter can
 * return the same structure later; components only receive this profile.
 */
export function buildMyTeamProfile(teamId, scenarioId) {
  const team = TEAM_DEFINITIONS[teamId] || TEAM_DEFINITIONS[DEFAULT_PREVIEW_SELECTION.teamId];
  const scenario = SCENARIO_DEFINITIONS.find((item) => item.id === scenarioId)
    || SCENARIO_DEFINITIONS.find((item) => item.id === DEFAULT_PREVIEW_SELECTION.scenarioId);
  const phase = team.phases[scenario.phaseKey] || ZERO_PHASE;
  const cases = scenario.casesPhase === 'sealed' ? [] : buildCases(team, phase);
  const progress = calculateInvestigationProgress(cases, team.totalChallenges);
  const tournament = scenario.tournament(team);

  return {
    team: {
      id: team.id,
      name: team.name,
      teamId: team.teamId,
      emblemCode: team.emblemCode,
      emblem: team.emblem,
      accent: team.accent,
      members: team.members,
      workstation: team.workstation,
    },
    competition: {
      state: scenario.state,
      phaseLabel: scenario.phaseLabel,
      statusLabel: scenario.status.label,
      statusTone: scenario.status.tone,
      statusNote: scenario.status.note,
    },
    // Official statistics only. The mock `practice` fields stay outside this
    // contract and are never shown or included in progress.
    statistics: {
      rank: phase.rank,
      rankTotal: phase.totalTeams,
      points: phase.points,
      solved: phase.solved,
      submissions: phase.submissions,
      progress,
    },
    cases,
    tournament: {
      ...tournament,
      seed: scenario.seedAvailable ? team.seed : null,
      seedLabel: scenario.seedAvailable ? `#${padSeed(team.seed)}` : 'Pending',
    },
  };
}

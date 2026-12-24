// Fictional preview publication. Values marked pending are not regulations.
// A future authorized service must supply a published snapshot and enforce
// confidentiality; this client-side selector is not an authorization boundary.
export const previewDocument = {
  id: 'C-ODE-OP-001',
  title: 'The C-ODE Protocol',
  status: 'published',
  version: 'PREVIEW 01',
  revisionId: 'preview-01',
  supersedesVersion: null,
  publishedAt: null,
  sections: [
    {
      id: 'team', status: 'published', number: '01', file: 'FILE / TM-01', title: 'Team Protocol', icon: 'team', visual: 'team', visualStatus: 'published',
      description: 'One team. Two operatives. A single authorized workstation.',
      visualContent: { caption: 'UNIT CONFIGURATION', meta: 'AUTHORIZED PERSONNEL ONLY', operatives: ['OPERATIVE 01', 'OPERATIVE 02'], accountCount: '01', account: 'SHARED ACCOUNT', workstationCount: '01', workstation: 'ASSIGNED PC', footer: 'CREDENTIALS ISSUED BY ADMINISTRATOR' },
      regulations: [
        { id: 'team-1', status: 'published', text: 'Each team consists of two members.' },
        { id: 'team-2', status: 'published', text: 'Each team uses one shared team account and one assigned competition PC.' },
        { id: 'team-3', status: 'published', text: 'Team credentials are issued by the administrator. There is no public registration.' },
      ],
      critical: { status: 'published', text: 'Administrator-issued credentials are for the assigned team account.' },
      configuration: [],
    },
    {
      id: 'format', status: 'published', number: '02', file: 'FILE / TF-02', title: 'Tournament Format', icon: 'format', visual: 'format', visualStatus: 'published',
      description: 'Investigation gives way to knockout. Every phase has a purpose.',
      visualContent: { caption: 'OPERATION SEQUENCE', meta: 'PHASE PROGRESSION', phases: [{ number: '01', title: 'INVESTIGATION', detail: 'Challenges → ranking → seed' }, { number: '02', title: 'KNOCKOUT', detail: 'Seeded tournament matches' }], bracketLabel: 'Illustrative tournament bracket and third-place match', final: 'FINAL', placement: 'THIRD-PLACE MATCH', note: 'ILLUSTRATIVE STRUCTURE // NOT A FIXED TEAM COUNT' },
      regulations: [
        { id: 'format-1', status: 'published', text: 'Phase One consists of solving programming challenges and accumulating points.' },
        { id: 'format-2', status: 'published', text: 'Phase One ranking determines tournament seeding.' },
        { id: 'format-3', status: 'published', text: 'Challenges can be unlocked in batches. Previously unlocked challenges remain available when additional batches are unlocked, subject to the active competition phase.' },
        { id: 'format-4', status: 'published', text: 'Phase Two consists of knockout matches. The tournament includes a third-place match.' },
      ],
      configuration: [{ id: 'format', label: 'Tournament format configuration', sourceKey: 'tournamentFormat', status: 'pending', value: null }],
    },
    {
      id: 'scoring', status: 'published', number: '03', file: 'FILE / SC-03', title: 'Scoring System', icon: 'scoring', visual: 'scoring', visualStatus: 'published',
      description: 'The official scoring configuration will define how points are awarded.',
      visualContent: { caption: 'DYNAMIC SCORING', meta: 'CONFIGURATION FRAMEWORK', vertical: 'POINTS', horizontal: 'TIME →', placeholder: 'OFFICIAL CONFIGURATION', legend: ['OFFICIAL COMPETITION', 'PRACTICE EXCLUDED'] },
      regulations: [
        { id: 'scoring-1', status: 'published', text: 'Phase One points contribute to the ranking used for tournament seeding.' },
        { id: 'scoring-2', status: 'published', text: 'Practice activity does not contribute to official competition points.' },
      ],
      configuration: [
        { id: 'timer', label: 'Timer start condition', sourceKey: 'scoring.timerStart', status: 'pending', value: null },
        { id: 'initial', label: 'Initial points', sourceKey: 'scoring.initialPoints', status: 'pending', value: null },
        { id: 'decay', label: 'Decay interval / amount', sourceKey: 'scoring.decay', status: 'pending', value: null },
        { id: 'minimum', label: 'Minimum points', sourceKey: 'scoring.minimumPoints', status: 'pending', value: null },
        { id: 'knockout', label: 'Knockout scoring', sourceKey: 'scoring.knockout', status: 'pending', value: null },
      ],
    },
    {
      id: 'time', status: 'published', number: '04', file: 'FILE / TL-04', title: 'Time Limits', icon: 'time', visual: 'time', visualStatus: 'published',
      description: 'The official schedule and timing policy will be published when confirmed.',
      visualContent: { caption: 'TIME DIRECTIVE', meta: 'PHASE / MATCH / PAUSE' },
      regulations: [],
      configuration: [
        { id: 'competition', label: 'Competition duration', sourceKey: 'competitionDuration', status: 'pending', value: null },
        { id: 'phase', label: 'Phase durations', sourceKey: 'phaseDurations', status: 'pending', value: null },
        { id: 'match', label: 'Match durations', sourceKey: 'matchDuration', status: 'pending', value: null },
        { id: 'pause', label: 'Pause / resume behavior', sourceKey: 'pauseResume', status: 'pending', value: null },
      ],
    },
    {
      id: 'submission', status: 'published', number: '05', file: 'FILE / SB-05', title: 'Submission Rules', icon: 'submission', visual: 'submission', visualStatus: 'published',
      description: 'Test your approach. Submit your solution. Receive the official verdict.',
      visualContent: { caption: 'SOLUTION WORKFLOW', meta: 'OFFICIAL EVALUATION', steps: ['CODE', 'RUN', 'SUBMIT', 'VERDICT'], tests: [{ title: 'PUBLIC TESTS', detail: 'Available examples' }, { title: 'CUSTOM INPUT', detail: 'Team-provided input' }, { title: 'HIDDEN TESTS', detail: 'Private evaluation' }] },
      regulations: [
        { id: 'submission-1', status: 'published', text: 'Run and Submit are separate actions.' },
        { id: 'submission-2', status: 'published', text: 'Official submissions are evaluated using public and hidden tests.' },
        { id: 'submission-3', status: 'published', text: 'Hidden test cases and other teams’ solutions must remain private.' },
      ],
      configuration: [{ id: 'limits', label: 'Submission limits', sourceKey: 'submissionLimits', status: 'pending', value: null }],
      critical: { status: 'published', text: 'Hidden tests and other teams’ solutions are private.' },
    },
    {
      id: 'tie', status: 'published', number: '06', file: 'FILE / TB-06', title: 'Tie Breaker', icon: 'tie', visual: 'tie', visualStatus: 'published',
      description: 'Official Phase One rankings resolve ties in strict priority order.',
      visualContent: { caption: 'TIE RESOLUTION', meta: 'OFFICIAL CRITERIA' },
      regulations: [
        { id: 'tie-1', status: 'published', text: 'Higher total points rank first.' },
        { id: 'tie-2', status: 'published', text: 'If points tie, the team with more distinct solved challenges ranks first.' },
        { id: 'tie-3', status: 'published', text: 'If still tied, the team with fewer official incorrect submissions ranks first. Free Run attempts do not count.' },
        { id: 'tie-4', status: 'published', text: 'If still tied, the earlier last accepted submission in Phase One ranks first. Teams with no accepted submission share a missing timestamp.' },
        { id: 'tie-5', status: 'published', text: 'A recorded random draw resolves any complete tie remaining at official ranking confirmation.' },
      ],
      configuration: [],
    },
    {
      id: 'fair', status: 'published', number: '07', file: 'FILE / FP-07', title: 'Fair Play', icon: 'fair', visual: 'fair', visualStatus: 'published',
      description: 'Protect the integrity and confidentiality of the competition.',
      visualContent: { caption: 'COMPETITIVE INTEGRITY', meta: 'RESTRICTIONS / PENALTIES' },
      regulations: [
        { id: 'fair-1', status: 'published', text: 'Hidden test cases and other teams’ solutions must remain private.' },
      ],
      configuration: [
        { id: 'restrictions', label: 'Detailed restrictions', status: 'pending', value: null },
        { id: 'penalties', label: 'Penalties', status: 'pending', value: null },
      ],
    },
  ],
};

import { ROLE_IDS } from './adminModel';

// Fictional, independently selected snapshots. No timer, scoring, or event
// control is simulated; all values are fixed examples, never authoritative.
export const MOCK_STATES = {
  standby: { label: 'Standby', tone: 'neutral', phase: 'Pre-competition', round: 'Not started', wave: 'Not started', timer: null, progress: 0, note: 'Waiting for an authorized start.', actions: 'standby', metrics: { active: 0, unlocked: 0, submissions: 0, accepted: 0 } },
  running: { label: 'Running', tone: 'success', phase: 'Phase One · Investigation', round: 'Not applicable', wave: 'Wave 02', timer: '01:24:18', progress: 48, note: 'Investigation phase in progress.', actions: 'running' },
  paused: { label: 'Paused', tone: 'warning', phase: 'Phase One · Investigation', round: 'Not applicable', wave: 'Wave 02', timer: '01:24:18', progress: 48, note: 'Competition paused by command.', actions: 'paused' },
  transition: { label: 'Phase transition', tone: 'warning', phase: 'Between phases', round: 'Not started', wave: 'Phase One complete', timer: null, progress: 60, note: 'Phase One results awaiting next phase.', actions: 'transition', metrics: { active: 0 } },
  knockout: { label: 'Knockout', tone: 'success', phase: 'Phase Two · Knockout', round: 'Quarterfinals', wave: 'Not applicable', timer: null, progress: 75, note: 'Knockout matches in progress.', actions: 'knockout' },
  completed: { label: 'Completed', tone: 'info', phase: 'Competition complete', round: 'Finals complete', wave: 'Complete', timer: null, progress: 100, note: 'Final competition record available.', actions: 'completed', metrics: { active: 0 } },
};

export const MOCK_DASHBOARD = {
  operator: { name: 'Alex Morgan', role: 'Competition administrator', roleId: ROLE_IDS.ADMIN, initials: 'AM' },
  connection: 'Connected',
  metrics: { registered: 16, connected: 14, active: 12, challenges: 15, unlocked: 10, submissions: 148, accepted: 64 },
  projector: { connection: 'Connected', scene: 'Competition standby', audio: 'Ready · Muted', display: 'PROJECTOR OUTPUT', detail: 'Standby scene' },
  teams: [
    { id: 'cw', name: 'Cipher Works', code: 'CW', connection: 'Connected', rank: 1, points: 6840, solved: 9, status: 'Active' },
    { id: 'ns', name: 'Null Signal', code: 'NS', connection: 'Connected', rank: 2, points: 6420, solved: 9, status: 'Active' },
    { id: 'bb', name: 'Byte Brigade', code: 'BB', connection: 'Connected', rank: 3, points: 6110, solved: 8, status: 'Active' },
    { id: 'st', name: 'Stack Trace', code: 'ST', connection: 'Connected', rank: 4, points: 5760, solved: 8, status: 'Active' },
    { id: 'll', name: 'Logic Labs', code: 'LL', connection: 'Reconnecting', rank: 5, points: 5430, solved: 7, status: 'Active' },
    { id: 'rs', name: 'Red Shift', code: 'RS', connection: 'Connected', rank: 6, points: 5020, solved: 7, status: 'Active' },
    { id: 'df', name: 'Dark Fiber', code: 'DF', connection: 'Disconnected', rank: 7, points: 4680, solved: 6, status: 'Standby' },
    { id: 'vz', name: 'Vector Zero', code: 'VZ', connection: 'Connected', rank: 8, points: 4340, solved: 6, status: 'Active' },
  ],
  activity: [
    { id: 1, type: 'submission', title: 'Submission accepted', detail: 'Cipher Works · Case 08', time: '14:32:18' },
    { id: 2, type: 'connection', title: 'Team connected', detail: 'Stack Trace · PC-04', time: '14:30:42' },
    { id: 3, type: 'wave', title: 'Challenge wave updated', detail: 'Wave 02 · unlocked', time: '14:25:00' },
    { id: 4, type: 'projector', title: 'Projector scene changed', detail: 'Competition standby', time: '14:20:31' },
    { id: 5, type: 'admin', title: 'Administrator action', detail: 'Operation status reviewed', time: '14:18:05' },
    { id: 6, type: 'competition', title: 'Competition state changed', detail: 'Investigation phase started', time: '14:00:00' },
  ],
};

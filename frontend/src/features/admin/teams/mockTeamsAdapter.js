// Browser-local development mock. It stores roster changes in localStorage
// under a shared preview key, never stores passwords, hashes or real sessions,
// and is not an authentication or authorization boundary.
const INITIAL_TEAMS = [
  { id: 'TM-0001', name: 'Cipher Works', members: ['Maya Chen', 'Arjun Patel'], workstation: 'PC-01', emblem: '/images/phase-leader/cipher-works.svg', account: 'Enabled', connection: 'Connected', competition: 'Active', rank: 1, points: 6840, solved: 9, submissions: 14, seed: 1, matchStatus: 'Awaiting knockout', lastActivity: '14:32', hasOfficialRecords: true, distributed: true },
  { id: 'TM-0002', name: 'Shadow', members: ['Nora Ellis', 'Victor Hale'], workstation: 'PC-02', emblem: '/images/battle-intro/shadow-crest.svg', account: 'Enabled', connection: 'Connected', competition: 'Active', rank: 2, points: 6420, solved: 9, submissions: 13, seed: 2, matchStatus: 'Awaiting knockout', lastActivity: '14:30', hasOfficialRecords: true, distributed: true },
  { id: 'TM-0003', name: 'Phantom', members: ['Leila Farouk', 'Owen Gallagher'], workstation: 'PC-03', emblem: '/images/battle-intro/phantom-crest.svg', account: 'Enabled', connection: 'Reconnecting', competition: 'Active', rank: 3, points: 6110, solved: 8, submissions: 12, seed: 3, matchStatus: 'Awaiting knockout', lastActivity: '14:27', hasOfficialRecords: true, distributed: true },
  { id: 'TM-0004', name: 'Null Signal', members: ['Elena Voss', 'Idris Bello'], workstation: 'PC-04', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: 4, points: 5760, solved: 8, submissions: 11, seed: null, matchStatus: 'Not scheduled', lastActivity: '14:21', hasOfficialRecords: true, distributed: true },
  { id: 'TM-0005', name: 'Byte Brigade', members: ['Sofia Marino', 'Kenji Watanabe'], workstation: 'PC-05', emblem: '', account: 'Disabled', connection: 'Offline', competition: 'Eliminated', rank: 5, points: 5430, solved: 7, submissions: 10, seed: 5, matchStatus: 'Eliminated', lastActivity: '13:48', hasOfficialRecords: true, distributed: true },
  { id: 'TM-0006', name: 'Stack Trace', members: ['Noor Haddad', 'Theo Lindqvist'], workstation: 'PC-06', emblem: '', account: 'Enabled', connection: 'Connected', competition: 'Active', rank: 6, points: 5020, solved: 7, submissions: 10, seed: null, matchStatus: 'Not scheduled', lastActivity: '14:18', hasOfficialRecords: true, distributed: false },
  { id: 'TM-0007', name: 'Logic Labs', members: ['Amara Okafor', 'Lucas Ferreira'], workstation: 'PC-07', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0008', name: 'Red Meridian', members: ['Ari Kim', 'Jon Bell'], workstation: 'PC-08', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0009', name: 'Echo Forge', members: ['Priya Shah', 'Mateo Ruiz'], workstation: 'PC-09', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0010', name: 'Packet Nine', members: ['Hana Ito', 'Caleb Moore'], workstation: 'PC-10', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0011', name: 'Glass Key', members: ['Dalia Mensah', 'Evan Cole'], workstation: 'PC-11', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0012', name: 'Vector North', members: ['Sana Iqbal', 'Milo Grant'], workstation: 'PC-12', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0013', name: 'Copper Byte', members: ['Inez Park', 'Omar Reed'], workstation: 'PC-13', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0014', name: 'Night Index', members: ['Rhea Stone', 'Luis Vega'], workstation: 'PC-14', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0015', name: 'Blue Hash', members: ['Tessa Wong', 'Samir Khan'], workstation: 'PC-15', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
  { id: 'TM-0016', name: 'Trace Union', members: ['Mara Silva', 'Nico Hart'], workstation: 'PC-16', emblem: '', account: 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: '—', hasOfficialRecords: false, distributed: false },
];

const clean = (value) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
const key = (value) => clean(value).toLocaleLowerCase();
const copy = (team) => ({ ...team, members: [...team.members], session: { ...team.session }, activity: team.activity.map((item) => ({ ...item })) });

function normalizeTeam(team) {
  return {
    ...team,
    musicMuted: Boolean(team.musicMuted),
    session: { state: team.connection === 'Connected' ? 'active' : team.connection === 'Reconnecting' ? 'reconnecting' : 'offline', connectedAt: null, disconnectedAt: null },
    activity: [{ id: 'initial', text: 'Fictional team record loaded.', time: 'Preview' }],
  };
}

export function validateTeam(fields, teams, excludeId = null, { passwordRequired = false } = {}) {
  const errors = {};
  const name = clean(fields.name);
  const members = [clean(fields.members?.[0]), clean(fields.members?.[1])];
  const workstation = clean(fields.workstation);
  if (!Array.isArray(fields.members) || fields.members.length !== 2) errors.members = 'A team must contain exactly two members.';
  if (!name) errors.name = 'Enter a team name.';
  else if (teams.some((team) => team.id !== excludeId && key(team.name) === key(name))) errors.name = 'This team name is already assigned.';
  if (!members[0]) errors.member1 = 'Enter the first member’s full name.';
  if (!members[1]) errors.member2 = 'Enter the second member’s full name.';
  if (!workstation) errors.workstation = 'Enter a workstation identifier.';
  else if (teams.some((team) => team.id !== excludeId && key(team.workstation) === key(workstation))) errors.workstation = 'This workstation is already assigned.';
  if (passwordRequired && (typeof fields.password !== 'string' || !fields.password.trim())) errors.password = 'Enter or generate a password.';
  if (passwordRequired && !['Enabled', 'Disabled'].includes(fields.account)) errors.account = 'Choose a valid account status.';
  return errors;
}

export function generateMockPassword(prefix = 'DEMO-') {
  if (!globalThis.crypto?.getRandomValues) throw new Error('Password generation is unavailable in this browser.');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  return `${prefix}${Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('')}`;
}

export function createMockTeamsAdapter({ storage = null, storageKey = 'code-teams-preview-v1', initialTeams = INITIAL_TEAMS, live = false } = {}) {
  let teams = initialTeams.map(normalizeTeam);
  let next = teams.length + 1;
  let stored = null;
  const listeners = new Set();
  const load = () => {
    if (!storage) return;
    const raw = storage.getItem(storageKey);
    if (!raw || raw === stored) return;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.teams) || !Number.isSafeInteger(saved.next)) throw new Error('Invalid local team data.');
    teams = saved.teams;
    next = saved.next;
    stored = raw;
  };
  load();
  const get = (id) => {
    const team = teams.find((item) => item.id === id);
    if (!team) throw new Error('Team not found in this preview.');
    return team;
  };
  const record = (team, text) => {
    const clock = new Date().toISOString().slice(0, 16).replace('T', ' ');
    team.activity = [{ id: `${Date.now()}-${team.activity.length}`,
      text: live ? text.replace(' in preview', '').replace('Mock credential', 'Credential').replace('Mock session', 'Session') : text,
      time: live ? `${clock} UTC` : 'Just now · mock' }, ...team.activity].slice(0, 50);
    team.lastActivity = live ? clock.slice(11) : 'Just now';
  };
  const ensureValid = (fields, excludeId, options) => {
    const errors = validateTeam(fields, teams, excludeId, options);
    if (Object.keys(errors).length) { const error = new Error('Please correct the highlighted fields.'); error.fields = errors; throw error; }
  };
  const adapter = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refresh() { load(); listeners.forEach((listener) => listener()); },
    list: () => teams.map(copy),
    nextId: () => `TM-${String(next).padStart(4, '0')}`,
    create(fields) {
      ensureValid(fields, null, { passwordRequired: true });
      const team = normalizeTeam({ id: `TM-${String(next++).padStart(4, '0')}`, name: clean(fields.name), members: [clean(fields.members[0]), clean(fields.members[1])], workstation: clean(fields.workstation), emblem: fields.emblem || '', account: fields.account === 'Disabled' ? 'Disabled' : 'Enabled', connection: 'Offline', competition: 'Standby', rank: null, points: 0, solved: 0, submissions: 0, seed: null, matchStatus: 'Not scheduled', lastActivity: 'Just now', hasOfficialRecords: false, distributed: false });
      if (live) team.activity = [];
      record(team, 'Team account created in preview.');
      teams = [...teams, team];
      return copy(team);
    },
    update(id, fields) {
      const team = get(id);
      const workstation = fields.workstation ?? team.workstation;
      ensureValid({ ...fields, workstation }, id);
      team.name = clean(fields.name); team.members = [clean(fields.members[0]), clean(fields.members[1])]; team.emblem = fields.emblem || '';
      team.workstation = clean(workstation);
      if (typeof fields.musicMuted === 'boolean') team.musicMuted = fields.musicMuted;
      record(team, 'Team identity updated in preview.');
      return copy(team);
    },
    reassign(id, workstation) {
      const team = get(id);
      ensureValid({ ...team, workstation }, id);
      team.workstation = clean(workstation);
      record(team, 'Workstation reassigned in preview.');
      return copy(team);
    },
    setEnabled(id, enabled) {
      const team = get(id);
      team.account = enabled ? 'Enabled' : 'Disabled';
      record(team, `Account ${enabled ? 'enabled' : 'disabled'} in preview.`);
      return copy(team);
    },
    resetCredential(id) {
      const team = get(id);
      team.distributed = false;
      record(team, 'Mock credential reset; distribution pending.');
      return copy(team);
    },
    terminate(id) {
      const team = get(id);
      team.session = { ...team.session, state: 'offline', disconnectedAt: new Date().toISOString() };
      team.connection = 'Offline';
      record(team, 'Mock session marked offline.');
      return copy(team);
    },
    markDistributed(id) { const team = get(id); team.distributed = true; record(team, 'Credential distribution marked in preview.'); return copy(team); },
    remove(id, { hasOfficialRecords = false } = {}) {
      const team = get(id);
      if (team.hasOfficialRecords || hasOfficialRecords) throw new Error('This preview blocks deletion of teams with official competition records.');
      teams = teams.filter((item) => item.id !== id);
    },
  };
  for (const [name, method] of Object.entries(adapter)) {
    if (['list', 'nextId', 'subscribe', 'refresh'].includes(name)) continue;
    adapter[name] = (...args) => {
      if (storage && storage.getItem(storageKey) !== stored) throw new Error('Local teams changed in another tab. Refresh and try again.');
      const before = structuredClone(teams);
      const previousNext = next;
      try {
        const result = method(...args);
        if (storage) {
          const raw = JSON.stringify({ teams, next });
          storage.setItem(storageKey, raw);
          stored = raw;
        }
        listeners.forEach((listener) => listener());
        return result;
      } catch (error) { teams = before; next = previousNext; throw error; }
    };
  }
  return adapter;
}

// Export allowlist prevents credentials, sessions, internal notes or record
// details from entering ordinary roster files. Neutralize spreadsheet formulas.
export function rosterCsv(teams) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [['Team ID', 'Team name', 'Member 1', 'Member 2', 'Workstation', 'Account status', 'Connection status', 'Competition status'],
    ...teams.map((team) => [team.id, team.name, ...team.members, team.workstation, team.account, team.connection, team.competition])];
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

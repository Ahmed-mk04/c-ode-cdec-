import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMockTeamsAdapter, validateTeam } from '../frontend/src/features/admin/teams/mockTeamsAdapter.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { officialTeamData, teamAuditSummary } from '../frontend/src/features/admin/teams/teamManagementData.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

const fields = (overrides = {}) => ({
  name: 'Example Unit',
  members: ['First Member', 'Second Member'],
  workstation: 'PC-99',
  account: 'Enabled',
  password: 'fictional-preview-value',
  ...overrides,
});

describe('Teams Management mock validation', () => {
  it('requires a name, two members, workstation, account status and credential on create', () => {
    const errors = validateTeam(fields({ name: ' ', members: ['', ''], workstation: '', account: '', password: ' ' }), [], null, { passwordRequired: true });
    for (const key of ['name', 'member1', 'member2', 'workstation', 'account', 'password']) assert.ok(errors[key], key);
  });

  it('rejects member arrays with fewer or more than two entries', () => {
    assert.ok(validateTeam(fields({ members: ['One'] }), []).members);
    assert.ok(validateTeam(fields({ members: ['One', 'Two', 'Three'] }), []).members);
    assert.ok(validateTeam(fields({ members: null }), []).members);
    assert.equal(validateTeam(fields(), []).members, undefined);
  });

  it('rejects duplicate normalized names and workstations, while allowing the current team', () => {
    const adapter = createMockTeamsAdapter();
    const teams = adapter.list();
    const existing = teams[0];
    const duplicate = validateTeam(fields({ name: `  ${existing.name.toUpperCase()}  `, workstation: existing.workstation.toLowerCase() }), teams);
    assert.ok(duplicate.name);
    assert.ok(duplicate.workstation);
    const unchanged = validateTeam({ ...existing }, teams, existing.id);
    assert.equal(unchanged.name, undefined);
    assert.equal(unchanged.workstation, undefined);
  });

  it('rejects invalid account status and never stores issued mock credentials', () => {
    const adapter = createMockTeamsAdapter();
    assert.throws(() => adapter.create(fields({ account: 'Invalid' })), /highlighted fields/);
    const input = fields();
    const team = adapter.create(input);
    assert.equal(team.account, 'Enabled');
    assert.equal(JSON.stringify(adapter.list()).includes(input.password), false);
  });

  it('enforces workstation uniqueness on reassignment and guards recorded teams', () => {
    const adapter = createMockTeamsAdapter();
    const team = adapter.create(fields());
    assert.throws(() => adapter.reassign(team.id, adapter.list()[0].workstation), /highlighted fields/);
    assert.throws(() => adapter.remove(adapter.list()[0].id), /official competition records/);
    adapter.remove(team.id);
    assert.equal(adapter.list().some((item) => item.id === team.id), false);
  });
  it('validates workstation edits and persists only the mock music preference', () => {
    const adapter = createMockTeamsAdapter();
    const team = adapter.create(fields());
    assert.throws(() => adapter.update(team.id, fields({ workstation: adapter.list()[0].workstation })), /highlighted fields/);
    const changed = adapter.update(team.id, fields({ workstation: 'PC-100', musicMuted: true }));
    assert.equal(changed.workstation, 'PC-100');
    assert.equal(changed.musicMuted, true);
    assert.equal(Object.hasOwn(changed, 'password'), false);
  });

  it('blocks deletion when shared competition records exist and persists safe removals', () => {
    const storage = memoryStorage();
    const adapter = createMockTeamsAdapter({ storage });
    const team = adapter.create(fields());
    assert.throws(() => adapter.remove(team.id, { hasOfficialRecords: true }), /official competition records/);
    assert.equal(adapter.list().some((item) => item.id === team.id), true);
    adapter.remove(team.id, { hasOfficialRecords: false });
    assert.equal(createMockTeamsAdapter({ storage }).list().some((item) => item.id === team.id), false);
  });

  it('reads official points and record protection from competition without copying them into team storage', () => {
    const storage = memoryStorage();
    const adapter = createMockTeamsAdapter({ storage });
    const input = fields();
    const created = adapter.create(input);
    const competition = createCompetitionMock({ teams: adapter.list(), now: () => 1000 });
    competition.recordVerdict({
      teamId: created.id, challengeId: 'C1', phase: 'phase-one', verdict: 'accepted', at: 1000,
      scoring: { initialPoints: 100, decayInterval: 10, decayAmount: 5, minimumPoints: 0, wrongPenalty: 7 },
    });
    const team = adapter.list().find((item) => item.id === created.id);
    const data = officialTeamData({ team, roster: adapter.list(), competition: competition.snapshot(), tournament: null });
    assert.equal(data.points, 100);
    assert.equal(data.hasOfficialRecords, true);
    const saved = JSON.parse(storage.getItem('code-teams-preview-v1')).teams.find((item) => item.id === created.id);
    assert.equal(saved.points, 0);
    assert.equal(JSON.stringify(saved).includes(input.password), false);
  });

  it('persists team identity and music edits across reloads without credentials', () => {
    const storage = memoryStorage();
    const adapter = createMockTeamsAdapter({ storage });
    const input = fields();
    const created = adapter.create(input);
    adapter.update(created.id, { ...fields({ name: 'Renamed Unit', workstation: 'PC-101', musicMuted: true }), emblem: '/mock/emblem.svg' });
    const reloaded = createMockTeamsAdapter({ storage }).list().find((item) => item.id === created.id);
    assert.equal(reloaded.name, 'Renamed Unit');
    assert.equal(reloaded.workstation, 'PC-101');
    assert.equal(reloaded.emblem, '/mock/emblem.svg');
    assert.equal(reloaded.musicMuted, true);
    assert.equal(storage.getItem('code-teams-preview-v1').includes(input.password), false);
    const summary = teamAuditSummary({ ...reloaded, password: 'never-store-this' });
    assert.equal(Object.hasOwn(summary, 'password'), false);
    assert.equal(Object.hasOwn(summary, 'emblem'), false);
  });

  it('shares team audit events through the persisted competition log', () => {
    const storage = memoryStorage();
    const adapter = createMockTeamsAdapter();
    const team = adapter.create(fields());
    const first = createCompetitionMock({ teams: adapter.list(), storage, now: () => 1000 });
    first.recordTeamAudit('Create team', team.id, null, teamAuditSummary(team));
    first.recordTeamAudit('Update participant music', team.id, false, true);
    const reloaded = createCompetitionMock({ teams: adapter.list(), storage, now: () => 2000 }).snapshot();
    assert.deepEqual(reloaded.activity.slice(0, 2).map((entry) => entry.action), ['Update participant music', 'Create team']);
    assert.throws(() => first.recordTeamAudit('Unknown action', team.id, null, null), /Invalid team audit event/);
  });
});

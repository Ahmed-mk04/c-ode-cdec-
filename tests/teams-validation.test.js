import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMockTeamsAdapter, validateTeam } from '../frontend/src/features/admin/teams/mockTeamsAdapter.js';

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
});

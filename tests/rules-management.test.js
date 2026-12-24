import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMockRulesStore } from '../frontend/src/features/protocol/mockRulesStore.js';
import { getPublishedDocument } from '../frontend/src/features/protocol/rulesData.js';
import { previewDocument } from '../frontend/src/features/protocol/mockRulesData.js';
import { isMockRulesAdmin } from '../frontend/src/features/protocol/rulesRole.js';
import { rulesOriginDecision } from '../frontend/src/features/protocol/rulesOrigin.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('draft edits remain private until explicit mock publication and survive reload', () => {
  const storage = memoryStorage();
  const store = createMockRulesStore({ storage });
  const initial = store.snapshot();
  assert.equal(initial.published.sections.length, 7);
  let updates = 0;
  const unsubscribe = store.subscribe(() => { updates++; });
  store.saveDraft('team', 'First written rule\nSecond written rule');
  assert.equal(store.hasChanges(), true);
  assert.deepEqual(store.snapshot().published, initial.published);
  assert.deepEqual(createMockRulesStore({ storage }).snapshot().published, initial.published);
  store.publish();
  assert.equal(store.hasChanges(), false);
  const document = getPublishedDocument(createMockRulesStore({ storage }).snapshot().published);
  assert.deepEqual(document.sections.find((section) => section.id === 'team').regulations.map((rule) => rule.text), ['First written rule', 'Second written rule']);
  assert.equal(document.sections.find((section) => section.id === 'team').critical, null);
  assert.equal(document.sections.find((section) => section.id === 'tie').regulations.length, 5);
  assert.equal(updates, 2);
  unsubscribe();
});

test('empty drafts publish no invented rule and returned snapshots cannot mutate source', () => {
  const store = createMockRulesStore();
  const snapshot = store.snapshot();
  snapshot.published.sections[0].title = 'Modified outside store';
  assert.notEqual(store.snapshot().published.sections[0].title, 'Modified outside store');
  store.saveDraft('team', '');
  store.publish();
  const document = getPublishedDocument(store.snapshot().published);
  assert.deepEqual(document.sections[0].regulations, []);
  assert.equal(document.sections[0].critical, null);
  assert.throws(() => store.saveDraft('unknown', 'text'), /Invalid/);
  assert.equal(previewDocument.sections[0].regulations.length, 3);
});

test('storage failure does not falsely publish or save changes', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('denied'); } };
  const store = createMockRulesStore({ storage });
  const before = store.snapshot();
  assert.throws(() => store.saveDraft('team', 'Unsaved'));
  assert.deepEqual(store.snapshot(), before);
});

test('mock editing role is explicit and unavailable in production', () => {
  assert.equal(isMockRulesAdmin('?role=admin', true), true);
  assert.equal(isMockRulesAdmin('?role=team', true), false);
  assert.equal(isMockRulesAdmin('', true), false);
  assert.equal(isMockRulesAdmin('?role=admin', false), false);
});

test('unavailable storage reports an error rather than claiming a persistent save', () => {
  const store = createMockRulesStore({ requirePersistence: true });
  const before = store.snapshot();
  assert.throws(() => store.saveDraft('team', 'Not saved'), /storage is unavailable/);
  assert.deepEqual(store.snapshot(), before);
});

test('separate local views merge drafts before saving and publish the latest stored drafts', () => {
  const storage = memoryStorage();
  const first = createMockRulesStore({ storage });
  const second = createMockRulesStore({ storage });
  first.saveDraft('team', 'Team draft');
  second.saveDraft('fair', 'Fair play draft');
  first.publish();
  const published = createMockRulesStore({ storage }).snapshot().published;
  assert.deepEqual(published.sections.find((section) => section.id === 'team').regulations.map((rule) => rule.text), ['Team draft']);
  assert.deepEqual(published.sections.find((section) => section.id === 'fair').regulations.map((rule) => rule.text), ['Fair play draft']);
});

test('fresh loopback Rules previews use localhost without discarding existing origin data', () => {
  const location = new URL('http://127.0.0.1:3000/rules?role=admin#section');
  assert.deepEqual(rulesOriginDecision(location, true, memoryStorage()), { redirect: 'http://localhost:3000/rules?role=admin#section', warning: false });
  const existing = memoryStorage();
  existing.setItem('code-rules-preview-v1', '{"drafts":"preserve"}');
  assert.deepEqual(rulesOriginDecision(location, true, existing), { redirect: null, warning: true });
  assert.deepEqual(rulesOriginDecision(location, false, existing), { redirect: null, warning: false });
  assert.deepEqual(rulesOriginDecision(new URL('http://localhost:3000/rules'), true, existing), { redirect: null, warning: false });
  assert.deepEqual(rulesOriginDecision(location, true, { getItem: () => { throw new Error('denied'); } }), { redirect: null, warning: true });
});

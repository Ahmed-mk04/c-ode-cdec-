import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoEnabled, loginDestination, loginRedirect } from '../frontend/src/features/projector/projectorRoutes.js';

test('development demo survives authentication and returns to the requested page', () => {
  for (const page of ['/projector/championship', '/projector/phase-one-leader']) {
    const redirect = new URL(loginRedirect(page, true), 'http://localhost');
    assert.equal(redirect.searchParams.get('demo'), '1');
    assert.equal(loginDestination(redirect.search, true), `${page}?demo=1`);
  }
});

test('demo is development-only and the login return path is allowlisted', () => {
  assert.equal(demoEnabled('?demo=1', false), false);
  assert.equal(demoEnabled('?demo=0', true), false);
  assert.equal(loginDestination('?next=https://example.com&demo=1', true), '/projector/live-ranking?demo=1');
  assert.equal(loginDestination('?next=/projector/championship&demo=1', false), '/projector/championship');
  assert.equal(loginDestination('', true), '/projector/live-ranking');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CEREMONY_STEPS, moveCeremony } from '../frontend/src/features/projector/ceremony.js';

test('local ceremony has six bounded steps, holds while busy, and ignores key repeats', () => {
  assert.deepEqual(CEREMONY_STEPS, ['opening', 'third', 'second', 'champion', 'podium', 'closing']);
  let index = 0;
  assert.equal(moveCeremony(index, 'ArrowLeft', true), 0);
  assert.equal(moveCeremony(index, 'ArrowRight', false), 0);
  assert.equal(moveCeremony(index, 'ArrowRight', true, true), 0);
  assert.equal(moveCeremony(index, ' ', true), 0);
  for (let expected = 1; expected < 6; expected++) {
    index = moveCeremony(index, 'ArrowRight', true);
    assert.equal(index, expected);
    assert.equal(moveCeremony(index, 'ArrowRight', false), index);
  }
  assert.equal(moveCeremony(index, 'ArrowRight', true), 5);
  for (let expected = 4; expected >= 0; expected--) {
    index = moveCeremony(index, 'ArrowLeft', true);
    assert.equal(index, expected);
  }
});

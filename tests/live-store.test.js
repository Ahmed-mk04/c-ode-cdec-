import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmbeddedDatabase } from '../backend/src/live/database.js';
import { createStore } from '../backend/src/live/store.js';

// Each waiting change used to hold a database connection: 16 teams submitting
// together left none for reading, and requests failed after ten seconds.
test('simultaneous changes use one connection, in order, and survive a failure', async () => {
  const real = await createEmbeddedDatabase();
  let open = 0;
  let most = 0;
  const database = {
    query: real.query,
    async transaction(run) {
      open += 1;
      most = Math.max(most, open);
      try {
        await new Promise((resolve) => { setTimeout(resolve, 5); });
        return await real.transaction(run);
      } finally { open -= 1; }
    },
  };
  const store = createStore({ database });
  const add = (n) => store.change(({ world }) => {
    if (n === 3) throw new Error('refused');
    const list = JSON.parse(world.storage.getItem('order') ?? '[]');
    world.storage.setItem('order', JSON.stringify([...list, n]));
    return n;
  });
  const results = await Promise.allSettled([0, 1, 2, 3, 4, 5].map(add));
  assert.equal(most, 1);
  assert.deepEqual(results.map(({ status }) => status), ['fulfilled', 'fulfilled', 'fulfilled', 'rejected', 'fulfilled', 'fulfilled']);
  const { rows: [{ value }] } = await real.query("select value from c_ode.state where key = 'order'");
  assert.equal(value, '[0,1,2,4,5]');
  const { rows: [{ version }] } = await real.query('select version from c_ode.meta where id = 1');
  assert.equal(Number(version), 6);
  await real.close();
});

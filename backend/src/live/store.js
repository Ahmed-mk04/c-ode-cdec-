import { createWorld, memoryStorage } from "./world.js";

export function createStore({ database, now = () => Date.now() }) {
  let cache = { version: 0, entries: new Map() };
  let world = null;

  async function load(client, version) {
    if (cache.version === version) return cache.entries;
    // Never rewind: a slower request may still hold an older version number.
    const since = cache.version < version ? cache.version : 0;
    const { rows } = await client.query(
      "select key, value from c_ode.state where version > $1", [since]);
    const entries = new Map(since ? cache.entries : []);
    rows.forEach(({ key, value }) => entries.set(key, value));
    return entries;
  }
  const remember = (version, entries) => {
    if (version <= cache.version) return;
    cache = { version, entries };
    world = null;
  };

  return {
    async read(version, client = database) {
      const entries = await load(client, version);
      remember(version, entries);
      if (cache.version !== version) return createWorld({ storage: memoryStorage(entries), now });
      return (world ??= createWorld({ storage: memoryStorage(entries), now }));
    },
    // One competition change at a time, all or nothing.
    async change(run) {
      let after;
      const result = await database.transaction(async (tx) => {
        const meta = (await tx.query("select version, epoch, due_at from c_ode.meta where id = 1 for update")).rows[0];
        const version = Number(meta.version);
        const storage = memoryStorage(await load(tx, version));
        const current = createWorld({ storage, now });
        current.tick();
        let epoch = Number(meta.epoch);
        const value = await run({ tx, world: current, newEpoch: () => { epoch += 1; } });
        current.tick();
        const due = current.nextDeadline();
        const next = storage.changed.size ? version + 1 : version;
        for (const key of storage.changed) {
          await tx.query(
            `insert into c_ode.state (key, value, version) values ($1, $2, $3)
             on conflict (key) do update set value = excluded.value, version = excluded.version`,
            [key, storage.getItem(key), next]);
        }
        if (next !== version || epoch !== Number(meta.epoch) || due !== (meta.due_at === null ? null : Number(meta.due_at))) {
          await tx.query("update c_ode.meta set version = $1, epoch = $2, due_at = $3 where id = 1", [next, epoch, due]);
        }
        after = { version: next, entries: storage.entries() };
        return value;
      });
      remember(after.version, after.entries);
      return result;
    },
  };
}

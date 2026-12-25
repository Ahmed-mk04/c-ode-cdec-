import { gunzipSync, gzipSync } from "node:zlib";
import { createWorld, memoryStorage } from "./world.js";

// The score history passes 1 MB in a long event and is written at every change.
// Compressed, it is twelve times smaller for the database and the network.
const PACKED = "gzip:";
const pack = (value) => (value.length < 4096 ? value : PACKED + gzipSync(value).toString("base64"));
const unpack = (value) => (value.startsWith(PACKED)
  ? gunzipSync(Buffer.from(value.slice(PACKED.length), "base64")).toString() : value);

export function createStore({ database, now = () => Date.now() }) {
  let cache = { version: 0, entries: new Map() };
  let world = null;
  let line = Promise.resolve();

  async function load(client, version) {
    if (cache.version === version) return cache.entries;
    // Never rewind: a slower request may still hold an older version number.
    const since = cache.version < version ? cache.version : 0;
    const { rows } = await client.query(
      "select key, value from c_ode.state where version > $1", [since]);
    const entries = new Map(since ? cache.entries : []);
    rows.forEach(({ key, value }) => entries.set(key, unpack(value)));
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
    // One competition change at a time, all or nothing. Changes wait for their
    // turn here, not in PostgreSQL, where each would hold a connection and leave
    // none for the teams that only read.
    change(run) {
      const turn = line.then(() => this.apply(run));
      line = turn.catch(() => {});
      return turn;
    },
    async apply(run) {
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
        if (next !== version || epoch !== Number(meta.epoch) || due !== (meta.due_at === null ? null : Number(meta.due_at))) {
          // A single statement: every other change is waiting for this one.
          const keys = [...storage.changed];
          await tx.query(
            `with saved as (
               insert into c_ode.state (key, value, version)
               select key, value, $3::bigint from unnest($1::text[], $2::text[]) as entry (key, value)
               on conflict (key) do update set value = excluded.value, version = excluded.version
             )
             update c_ode.meta set version = $3::bigint, epoch = $4::bigint, due_at = $5::bigint where id = 1`,
            [keys, keys.map((key) => pack(storage.getItem(key))), next, epoch, due]);
        }
        after = { version: next, entries: storage.entries() };
        return value;
      });
      remember(after.version, after.entries);
      return result;
    },
  };
}

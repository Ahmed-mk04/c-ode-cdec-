import pg from "pg";
import { SCHEMA } from "./schema.js";

// `raw` is { query(sql, params), transaction(run) }; the schema is created once.
function withSchema(raw) {
  let ready;
  const prepare = () =>
    (ready ??= raw
      .query("select to_regclass('c_ode.assets') is not null as ok")
      .then(({ rows }) => {
        if (rows[0].ok) return undefined;
        return raw.transaction(async (tx) => {
          await tx.query("select pg_advisory_xact_lock(20261224)");
          await tx.exec(SCHEMA);
        });
      })
      .catch((error) => {
        ready = undefined;
        throw error;
      }));
  return {
    async query(sql, params) {
      await prepare();
      return raw.query(sql, params);
    },
    async transaction(run) {
      await prepare();
      return raw.transaction(run);
    },
    close: () => raw.close(),
  };
}

export function createPgDatabase({ connectionString, ca, max = 3 }) {
  const url = new URL(connectionString);
  const local = ["localhost", "127.0.0.1", "db", "::1", "[::1]"].includes(url.hostname);
  // The URL's sslmode would override the explicit setting below.
  url.searchParams.delete("sslmode");
  const pool = new pg.Pool({
    connectionString: url.toString(),
    max,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    // Supabase signs with its own authority: pass it in DATABASE_CA to verify it.
    ssl: local ? false : ca ? { ca } : { rejectUnauthorized: false },
  });
  pool.on("error", () => {});
  return withSchema({
    query: (sql, params) => pool.query(sql, params),
    async transaction(run) {
      const client = await pool.connect();
      let broken;
      try {
        await client.query("begin");
        const result = await run({
          query: (sql, params) => client.query(sql, params),
          exec: (sql) => client.query(sql),
        });
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback").catch((failure) => {
          broken = failure;
        });
        throw error;
      } finally {
        client.release(broken);
      }
    },
    close: () => pool.end(),
  });
}

// In-process PostgreSQL for tests and for a local rehearsal without Supabase.
export async function createEmbeddedDatabase(directory) {
  const { PGlite } = await import("@electric-sql/pglite");
  const lite = new PGlite(directory);
  await lite.waitReady;
  return withSchema({
    query: (sql, params) => lite.query(sql, params),
    transaction: (run) =>
      lite.transaction((tx) =>
        run({ query: (sql, params) => tx.query(sql, params), exec: (sql) => tx.exec(sql) })
      ),
    close: () => lite.close(),
  });
}

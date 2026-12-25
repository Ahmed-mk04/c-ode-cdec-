import { createApp } from "../app.js";
import { createLogger } from "../lib/logger.js";
import { createPgDatabase } from "./database.js";
import { createLiveRouter } from "./router.js";
import { loadLiveConfig } from "./config.js";

// The complete site API without Prisma, small enough for a Vercel function.
export function createLiveApp({ env = process.env, database: given, logger = createLogger({ level: env.LOG_LEVEL || "warn" }) } = {}) {
  const config = loadLiveConfig(given ? { ...env, DATABASE_URL: "postgres://embedded" } : env);
  if (config.problems.length) {
    logger.error({ problems: config.problems }, "Configuration is incomplete");
    return (_req, res) => {
      res.statusCode = 503;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: { code: "SETUP_REQUIRED", message: `Configuration to complete: ${config.problems.join("; ")}.` } }));
    };
  }
  const database = given ?? createPgDatabase({ connectionString: config.databaseUrl, ca: config.databaseCa });
  const hosted = Boolean(env.VERCEL);
  return createApp({
    logger,
    apiPrefix: "/api",
    database: {
      async check() {
        try {
          await database.query("select 1");
          return { status: "up" };
        } catch (error) {
          logger.error({ err: error }, "Database check failed");
          return { status: "down", code: "DATABASE_UNAVAILABLE" };
        }
      },
    },
    live: createLiveRouter({
      database, accounts: config.accounts, judgeToken: config.judgeToken,
      secureCookies: hosted || env.SECURE_COOKIES === "1", trustProxy: hosted,
    }),
  });
}

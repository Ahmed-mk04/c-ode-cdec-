import { config } from "./config/index.js";
import { createLogger } from "./lib/logger.js";
import { createPrismaClient } from "./lib/prisma.js";
import { createDatabaseService } from "./services/database.js";
import { createApp } from "./app.js";

const logger = createLogger({ level: config.logLevel });
const prisma = createPrismaClient({ databaseUrl: config.databaseUrl });
const database = createDatabaseService({
  prisma,
  timeoutMs: config.dbReadinessTimeoutMs,
  logger,
});
const app = createApp({ logger, database, apiPrefix: config.apiPrefix });

const server = app.listen(config.port, () => {
  logger.info(
    {
      port: config.port,
      nodeEnv: config.nodeEnv,
      apiPrefix: config.apiPrefix,
    },
    "C-ODE backend listening"
  );
});

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info({ signal }, "Shutting down backend");

  const forceExit = setTimeout(() => {
    logger.error("Shutdown timed out");
    process.exit(1);
  }, 10000);
  forceExit.unref();

  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, "HTTP server close failed");
    }

    try {
      await prisma.$disconnect();
    } catch (disconnectError) {
      logger.error({ err: disconnectError }, "Prisma disconnect failed");
    }

    clearTimeout(forceExit);
    process.exit(error ? 1 : 0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled rejection");
});
process.on("uncaughtException", (error) => {
  logger.fatal({ err: error }, "Uncaught exception");
  process.exit(1);
});

export default server;

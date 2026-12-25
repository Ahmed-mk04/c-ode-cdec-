import { randomUUID } from "node:crypto";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { pinoHttp } from "pino-http";
import healthRoutes from "./routes/health.js";
import { notFound, errorHandler } from "./middlewares/index.js";
import { createLogger } from "./lib/logger.js";

function genReqId(req, res) {
  const incoming = req.headers["x-request-id"];
  const id =
    typeof incoming === "string" && incoming.length > 0 && incoming.length <= 128
      ? incoming
      : randomUUID();
  res.setHeader("x-request-id", id);
  return id;
}

export function createApp({
  logger = createLogger({ level: "silent" }),
  database,
  apiPrefix = "/api",
  live,
} = {}) {
  const app = express();
  const healthPath = `${apiPrefix}/health`;

  app.disable("x-powered-by");
  app.locals.database = database;

  app.use(
    pinoHttp({
      logger,
      genReqId,
      autoLogging: {
        ignore: (req) => req.url === healthPath,
      },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
    })
  );
  app.use(helmet());
  // The site and its API share one address, so live routes need no CORS at all.
  if (live) app.use(apiPrefix, live);
  app.use(cors());
  app.use(express.json({ limit: "64kb" }));

  app.use(healthPath, healthRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

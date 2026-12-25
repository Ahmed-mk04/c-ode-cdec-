import pino from "pino";

const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
  "databaseUrl",
  "config.databaseUrl",
];

export function createLogger({ level = "info", ...options } = {}) {
  return pino({
    level,
    base: { service: "c-ode-backend" },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: REDACT_PATHS,
      censor: "[redacted]",
    },
    ...options,
  });
}

export function getHealth(_req, res) {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
}

export async function getReadiness(req, res) {
  const database = req.app?.locals?.database;

  if (!database || typeof database.check !== "function") {
    res.status(503).json({
      status: "not_ready",
      checks: {
        database: { status: "down", code: "DATABASE_NOT_CONFIGURED" },
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  let databaseCheck;
  try {
    databaseCheck = await database.check();
  } catch (error) {
    req.log?.error({ err: error }, "Readiness check failed unexpectedly");
    databaseCheck = { status: "down", code: "DATABASE_UNAVAILABLE" };
  }

  const ready = databaseCheck.status === "up";
  res.status(ready ? 200 : 503).json({
    status: ready ? "ready" : "not_ready",
    checks: { database: databaseCheck },
    timestamp: new Date().toISOString(),
  });
}

const DEFAULT_TIMEOUT_MS = 2000;

export function createDatabaseService({ prisma, timeoutMs = DEFAULT_TIMEOUT_MS, logger } = {}) {
  if (!prisma) {
    throw new Error("prisma client is required");
  }

  async function check() {
    const startedAt = Date.now();
    let timer;

    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Database readiness check timed out"));
        }, timeoutMs);
      });

      await Promise.race([prisma.$queryRaw`SELECT 1`, timeout]);

      return {
        status: "up",
        latencyMs: Date.now() - startedAt,
      };
    } catch (error) {
      const durationMs = Date.now() - startedAt;
      logger?.warn(
        {
          err: {
            name: error?.name ?? "Error",
            code: error?.code,
            message: error?.message,
          },
          durationMs,
        },
        "Database readiness check failed"
      );

      return {
        status: "down",
        latencyMs: durationMs,
        code: "DATABASE_UNAVAILABLE",
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return { check };
}

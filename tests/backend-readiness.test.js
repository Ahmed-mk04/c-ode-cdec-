import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../backend/src/app.js";

async function withServer(database, callback) {
  const app = createApp({ database });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));

  const { port } = server.address();
  try {
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe("backend health and readiness endpoints", () => {
  it("keeps liveness independent of database state", async () => {
    const database = {
      check: async () => {
        throw new Error("should not be called by liveness");
      },
    };

    await withServer(database, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.status, "ok");
      assert.equal(typeof body.timestamp, "string");
      assert.ok(response.headers.get("x-request-id"));
    });
  });

  it("reports ready when PostgreSQL responds", async () => {
    const database = { check: async () => ({ status: "up", latencyMs: 3 }) };

    await withServer(database, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health/ready`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.status, "ready");
      assert.deepEqual(body.checks.database, { status: "up", latencyMs: 3 });
    });
  });

  it("reports 503 not ready when PostgreSQL is unavailable", async () => {
    const database = {
      check: async () => ({ status: "down", latencyMs: 5, code: "DATABASE_UNAVAILABLE" }),
    };

    await withServer(database, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health/ready`);
      const body = await response.json();

      assert.equal(response.status, 503);
      assert.equal(body.status, "not_ready");
      assert.equal(body.checks.database.status, "down");
      assert.equal(body.checks.database.code, "DATABASE_UNAVAILABLE");
    });
  });

  it("reports 503 when no database service is configured", async () => {
    await withServer(undefined, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health/ready`);
      const body = await response.json();

      assert.equal(response.status, 503);
      assert.equal(body.status, "not_ready");
      assert.equal(body.checks.database.code, "DATABASE_NOT_CONFIGURED");
    });
  });

  it("returns the structured 404 envelope for unknown routes", async () => {
    await withServer(undefined, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/not-a-route`);
      const body = await response.json();

      assert.equal(response.status, 404);
      assert.equal(body.error.code, "NOT_FOUND");
      assert.equal(typeof body.requestId, "string");
    });
  });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../backend/src/config/env.js";

const validEnv = {
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://c_ode:secret@localhost:5432/c_ode?schema=public",
};

describe("backend environment validation", () => {
  it("applies defaults for optional variables", () => {
    const config = loadConfig(validEnv);

    assert.equal(config.nodeEnv, "test");
    assert.equal(config.port, 5000);
    assert.equal(config.apiPrefix, "/api");
    assert.equal(config.logLevel, "info");
    assert.equal(config.dbReadinessTimeoutMs, 2000);
    assert.equal(config.databaseUrl, validEnv.DATABASE_URL);
  });

  it("accepts explicit values and normalizes the API prefix", () => {
    const config = loadConfig({
      ...validEnv,
      NODE_ENV: "development",
      PORT: "5100",
      API_PREFIX: "/v1/",
      LOG_LEVEL: "debug",
      DB_READINESS_TIMEOUT_MS: "500",
    });

    assert.equal(config.port, 5100);
    assert.equal(config.apiPrefix, "/v1");
    assert.equal(config.logLevel, "debug");
    assert.equal(config.dbReadinessTimeoutMs, 500);
  });

  it("rejects a missing or non-PostgreSQL DATABASE_URL", () => {
    assert.throws(() => loadConfig({ NODE_ENV: "test" }), /DATABASE_URL/);
    assert.throws(
      () => loadConfig({ NODE_ENV: "test", DATABASE_URL: "mysql://localhost:3306/db" }),
      /DATABASE_URL must be a valid PostgreSQL connection URL/
    );
  });

  it("rejects invalid port, API prefix, log level and timeout values", () => {
    assert.throws(() => loadConfig({ ...validEnv, PORT: "70000" }), /PORT/);
    assert.throws(() => loadConfig({ ...validEnv, API_PREFIX: "api" }), /API_PREFIX/);
    assert.throws(() => loadConfig({ ...validEnv, LOG_LEVEL: "verbose" }), /LOG_LEVEL/);
    assert.throws(() => loadConfig({ ...validEnv, DB_READINESS_TIMEOUT_MS: "10" }), /DB_READINESS_TIMEOUT_MS/);
  });
});

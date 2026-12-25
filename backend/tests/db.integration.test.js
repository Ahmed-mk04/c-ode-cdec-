import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config/env.js";
import { createPrismaClient } from "../src/lib/prisma.js";
import { createDatabaseService } from "../src/services/database.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
let skipReason = false;

if (!testDatabaseUrl) {
  skipReason = "Set TEST_DATABASE_URL (database name must end with _test) to run database integration tests";
} else {
  try {
    const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");
    if (!databaseName.endsWith("_test")) {
      skipReason = `Refusing to run against "${databaseName}": TEST_DATABASE_URL database name must end with _test`;
    }
  } catch {
    skipReason = "TEST_DATABASE_URL is not a valid PostgreSQL URL";
  }
}

describe("PostgreSQL/Prisma integration", { skip: skipReason }, () => {
  let prisma;
  let database;

  before(() => {
    const testConfig = loadConfig({
      ...process.env,
      NODE_ENV: "test",
      DATABASE_URL: testDatabaseUrl,
      LOG_LEVEL: "silent",
    });
    prisma = createPrismaClient({ databaseUrl: testConfig.databaseUrl });
    database = createDatabaseService({ prisma, timeoutMs: 5000 });
  });

  after(async () => {
    await prisma?.$disconnect();
  });

  it("reports the PostgreSQL database as ready", async () => {
    const result = await database.check();
    assert.equal(result.status, "up", result.code ?? "database unreachable");
    assert.ok(result.latencyMs >= 0);
  });

  it("has the initial migration applied", async () => {
    const rows = await prisma.$queryRaw`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE finished_at IS NOT NULL
    `;
    assert.ok(
      rows.some((row) => row.migration_name.endsWith("_init")),
      "expected the initial infrastructure migration to be applied"
    );
  });

  it("can create, update and delete a schema_metadata row", async () => {
    const key = `probe-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    await prisma.schemaMetadata.create({ data: { key, value: "created" } });
    try {
      const updated = await prisma.schemaMetadata.update({
        where: { key },
        data: { value: "updated" },
      });
      assert.equal(updated.value, "updated");
    } finally {
      await prisma.schemaMetadata.deleteMany({ where: { key } });
    }
  });
});

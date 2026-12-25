import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPrismaClient } from "../backend/src/lib/prisma.js";

describe("Prisma client factory", () => {
  it("creates a client with the generated schema model without connecting", async () => {
    const prisma = createPrismaClient({
      databaseUrl: "postgresql://c_ode:secret@127.0.0.1:5432/c_ode?schema=public",
    });

    try {
      assert.equal(typeof prisma.$queryRaw, "function");
      assert.equal(typeof prisma.schemaMetadata?.findMany, "function");
    } finally {
      await prisma.$disconnect();
    }
  });

  it("requires a database URL", () => {
    assert.throws(() => createPrismaClient({}), /databaseUrl is required/);
  });
});

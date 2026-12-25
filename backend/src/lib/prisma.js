import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

export function createPrismaClient({
  databaseUrl,
  maxConnections = 10,
  connectionTimeoutMs = 5000,
} = {}) {
  if (!databaseUrl) {
    throw new Error("databaseUrl is required to create the Prisma client");
  }

  const adapter = new PrismaPg({
    connectionString: databaseUrl,
    max: maxConnections,
    connectionTimeoutMillis: connectionTimeoutMs,
  });

  return new PrismaClient({ adapter });
}

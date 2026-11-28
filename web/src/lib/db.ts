import { Pool } from "pg";

const globalForPool = globalThis as unknown as { pgPool?: Pool };

export function pool(): Pool {
  if (!globalForPool.pgPool) {
    const connectionString =
      process.env.DATABASE_URL ??
      "postgresql://yorkindex:yorkindex_dev@localhost:5433/yorkindex";
    globalForPool.pgPool = new Pool({ connectionString, max: 5 });
  }
  return globalForPool.pgPool;
}

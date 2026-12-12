/**
 * Carga los socios ficticios en la base indicada por SEED_DATABASE_URL.
 * No usa DATABASE_URL a propósito: hay que decir explícitamente a qué base va.
 */
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "../src/db/schema.ts";
import { seedDemoData } from "../src/db/seed.ts";

async function main() {
  const url = process.env.SEED_DATABASE_URL;
  if (!url) throw new Error("Falta SEED_DATABASE_URL.");
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("El seed no corre en producción.");
  }

  neonConfig.webSocketConstructor = ws;
  const pool = new Pool({ connectionString: url });
  try {
    const { members } = await seedDemoData(drizzle(pool, { schema }));
    console.log(`Listo: ${members} socios ficticios en ${new URL(url).host}`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

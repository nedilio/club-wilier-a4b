import { randomBytes } from "node:crypto";
import { count, notInArray } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema.ts";
import { DEMO_MEMBERS, DEMO_NOTIFICATIONS } from "./seed-data.ts";

type SeedDb = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Carga los socios ficticios. Se niega a correr si la base tiene cualquier otro
 * usuario: así nunca escribe en producción ni en una copia de ella. Se puede
 * repetir sin duplicar datos.
 */
export async function seedDemoData(db: SeedDb) {
  const [{ others }] = await db
    .select({ others: count() })
    .from(schema.users)
    .where(
      notInArray(
        schema.users.rut,
        DEMO_MEMBERS.map((member) => member.rut),
      ),
    );
  if (others > 0) {
    throw new Error(
      `La base tiene ${others} usuario(s) que no son de prueba. No se cargó nada.`,
    );
  }

  const now = new Date();
  for (const member of DEMO_MEMBERS) {
    const values = {
      ...member,
      email: "demo@example.com",
      updatedAt: now,
      lastSyncedAt: now,
    };
    await db
      .insert(schema.users)
      .values({
        ...values,
        qrToken: member.clubWilierNumber
          ? randomBytes(32).toString("hex")
          : null,
        createdAt: now,
      })
      // El qrToken existente se conserva: es la clave de los pases ya instalados.
      .onConflictDoUpdate({ target: schema.users.rut, set: values });
  }

  const [{ messages }] = await db
    .select({ messages: count() })
    .from(schema.notifications);
  if (messages === 0) {
    await db
      .insert(schema.notifications)
      .values(DEMO_NOTIFICATIONS.map((message) => ({ message })));
  }

  return { members: DEMO_MEMBERS.length };
}

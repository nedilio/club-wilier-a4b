import { beforeEach, describe, expect, it } from "vitest";
import { db, schema } from "@/db";
import { DEMO_MEMBERS } from "@/db/seed-data";
import { seedDemoData } from "@/db/seed";
import { validateRut } from "@/lib/auth/rut";
import { cleanDb, seedUser } from "../helpers/db";

describe("seedDemoData", () => {
  beforeEach(async () => {
    await cleanDb();
  });

  it("uses valid RUTs", () => {
    expect(DEMO_MEMBERS.every((member) => validateRut(member.rut))).toBe(true);
  });

  it("loads the demo members and can run twice keeping their QR", async () => {
    await seedDemoData(db);
    const first = await db.select().from(schema.users);
    await seedDemoData(db);
    const second = await db.select().from(schema.users);

    expect(second).toHaveLength(DEMO_MEMBERS.length);
    const tokens = (users: typeof first) =>
      Object.fromEntries(users.map((user) => [user.rut, user.qrToken]));
    expect(tokens(second)).toEqual(tokens(first));
  });

  it("refuses to write when there are other users", async () => {
    await seedUser();
    await expect(seedDemoData(db)).rejects.toThrow(/no son de prueba/);
    expect(await db.select().from(schema.users)).toHaveLength(1);
  });
});

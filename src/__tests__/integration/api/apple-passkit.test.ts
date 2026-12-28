import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { db, schema } from "@/db";
import { cleanDb, seedUser } from "../../helpers/db";

vi.mock("@/lib/wallet/apple", () => ({
  generateApplePass: vi.fn(() => Buffer.from("pase")),
}));
vi.mock("@/app/api/wallet/apple/route", () => ({ getAppleCerts: () => ({}) }));

import { GET as listUpdated } from "@/app/api/wallet/apple/v1/devices/[deviceId]/registrations/[passTypeId]/route";
import { GET as getPass } from "@/app/api/wallet/apple/v1/passes/[passTypeId]/[serialNumber]/route";

const passTypeId = "pass.cl.test";
const rut = "12345678-k";
const url = "http://localhost/api/wallet/apple/v1";

const download = (ifModifiedSince?: string) =>
  getPass(
    new NextRequest(`${url}/passes/${passTypeId}/${rut}`, {
      headers: {
        authorization: "ApplePass token",
        ...(ifModifiedSince ? { "if-modified-since": ifModifiedSince } : {}),
      },
    }),
    { params: Promise.resolve({ passTypeId, serialNumber: rut }) },
  );

describe("PassKit web service", () => {
  beforeEach(async () => {
    vi.stubEnv("APPLE_PASS_TYPE_ID", passTypeId);
    await db.delete(schema.walletRegistrations);
    await db.delete(schema.notifications);
    await cleanDb();
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await db.delete(schema.walletRegistrations);
    await db.delete(schema.notifications);
  });

  it("answers 204 when the device has no passes", async () => {
    const response = await listUpdated(new NextRequest(url), {
      params: Promise.resolve({ deviceId: "sin-pases", passTypeId }),
    });
    expect(response.status).toBe(204);
  });

  it("answers 304 until the pass changes", async () => {
    await seedUser({ rut, qrToken: "token" });
    await db.update(schema.users).set({ updatedAt: new Date("2026-01-01T10:00:00.456Z") });
    await db.insert(schema.walletRegistrations).values({
      userId: rut, platform: "APPLE", serialNumber: rut,
      deviceId: "device", pushToken: "push", authToken: "token",
    });

    const first = await download();
    expect(first.status).toBe(200);
    const lastModified = first.headers.get("last-modified")!;
    expect((await download(lastModified)).status).toBe(304);

    await db.insert(schema.notifications).values({ message: "Hola" });
    expect((await download(lastModified)).status).toBe(200);
  });
});

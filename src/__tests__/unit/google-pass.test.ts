import { existsSync } from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { decodeJwt } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GOOGLE_PASS_DESIGNS,
  buildGoogleWalletUrl,
  buildLoyaltyClass,
  canSaveGooglePass,
  getGooglePassDesign,
  syncLoyaltyClasses,
} from "@/lib/wallet/google";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const creds = {
  issuerId: "3388",
  serviceAccountEmail: "test@project.iam.gserviceaccount.com",
  privateKeyPem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
};
const user = {
  firstName: "Valentina",
  lastName: "Demo Black",
  rut: "99999903-4",
  clubWilierNumber: "9003",
  qrToken: "a".repeat(64),
  membershipName: "Team Black" as string | null,
};

async function decodeObject(overrides: Partial<typeof user> = {}) {
  const url = await buildGoogleWalletUrl({ ...user, ...overrides }, creds);
  const claims = decodeJwt(url.split("/save/")[1]) as {
    payload: { loyaltyObjects: Record<string, unknown>[] };
  };
  return { url, claims, object: claims.payload.loyaltyObjects[0] };
}

beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("GOOGLE_WALLET_ASSETS_URL", "https://assets.test/");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://club.test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getGooglePassDesign", () => {
  it("ignores case and spaces, and has no fallback", () => {
    expect(getGooglePassDesign(" team BLACK ")?.slug).toBe("team_black");
    expect(getGooglePassDesign("Otra")).toBeNull();
    expect(getGooglePassDesign(null)).toBeNull();
  });
});

describe("canSaveGooglePass", () => {
  it("needs the switch, credentials and a design", () => {
    vi.stubEnv("GOOGLE_WALLET_ISSUER_ID", "3388");
    vi.stubEnv("GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL", "a@b.c");
    vi.stubEnv("GOOGLE_WALLET_SERVICE_ACCOUNT_PRIVATE_KEY", "a2V5");
    expect(canSaveGooglePass("Team Black")).toBe(false);
    vi.stubEnv("GOOGLE_WALLET_ENABLED", "true");
    expect(canSaveGooglePass("Team Black")).toBe(true);
    expect(canSaveGooglePass("Wilier Privilege Club")).toBe(true);
    expect(canSaveGooglePass("Otra")).toBe(false);
    vi.stubEnv("GOOGLE_WALLET_ISSUER_ID", "");
    expect(canSaveGooglePass("Team Black")).toBe(false);
  });
});

describe("buildLoyaltyClass", () => {
  it.each(Object.values(GOOGLE_PASS_DESIGNS))(
    "uses public images that exist: $slug",
    (design) => {
      const result = buildLoyaltyClass(design, "3388");
      expect(result.id).toBe(`3388.clubwilier_${design.slug}_preview`);
      expect(result.programLogo.sourceUri.uri).toBe(
        `https://assets.test/${design.logo}`,
      );
      expect(existsSync(`public/${design.logo}`)).toBe(true);
      expect(existsSync(`public/${design.hero}`)).toBe(true);
    },
  );
});

describe("buildGoogleWalletUrl", () => {
  it("signs the member data for its membership class", async () => {
    const { claims, object, url } = await decodeObject();
    expect(claims).toMatchObject({ aud: "google", typ: "savetowallet" });
    expect(object).toMatchObject({
      id: "3388.clubwilier_preview_team_black_99999903_4",
      classId: "3388.clubwilier_team_black_preview",
      accountId: "#9003",
      accountName: "VALENTINA DEMO BLACK",
      barcode: { value: `https://club.test/api/verify/${user.qrToken}` },
    });
    expect(JSON.stringify(object.textModulesData)).not.toContain("99999903");
    expect(url.length).toBeLessThan(1800);
  });

  it("separates memberships and environments", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const { object } = await decodeObject({
      membershipName: "Cycling Adventure",
    });
    expect(object).toMatchObject({
      id: "3388.clubwilier_production_cycling_adventure_99999903_4",
      classId: "3388.clubwilier_cycling_adventure_production",
    });
  });

  it("rejects members without a design or QR token", async () => {
    await expect(decodeObject({ membershipName: "Otra" })).rejects.toThrow();
    await expect(
      buildGoogleWalletUrl({ ...user, qrToken: null }, creds),
    ).rejects.toThrow(/QR token/);
  });
});

describe("syncLoyaltyClasses", () => {
  it("creates missing classes and updates existing ones", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.includes("oauth2")) return Response.json({ access_token: "t" });
      calls.push(init.method!);
      if (init.method === "GET") {
        return new Response("{}", {
          status: url.includes("team_black") ? 404 : 200,
        });
      }
      const { id } = JSON.parse(init.body as string);
      return Response.json({ id, reviewStatus: "approved" });
    });

    expect(await syncLoyaltyClasses(creds)).toHaveLength(3);
    expect(calls).toEqual(["GET", "POST", "GET", "PATCH", "GET", "PATCH"]);
  });

  it("can target production classes from local", async () => {
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.includes("oauth2")) return Response.json({ access_token: "t" });
      if (init.method === "GET") return new Response("{}", { status: 404 });
      return Response.json(JSON.parse(init.body as string));
    });
    const ids = (await syncLoyaltyClasses(creds, "production")).map((c) => c.id);
    expect(ids).toEqual([
      "3388.clubwilier_team_black_production",
      "3388.clubwilier_cycling_adventure_production",
      "3388.clubwilier_wilier_privilege_production",
    ]);
  });

  it("stops when Google rejects a request", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("oauth2")
        ? Response.json({ access_token: "t" })
        : new Response("denied", { status: 403 }),
    );
    await expect(syncLoyaltyClasses(creds)).rejects.toThrow(/403/);
  });
});

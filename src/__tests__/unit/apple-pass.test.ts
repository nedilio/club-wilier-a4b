import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PASS_BACKGROUND,
  MEMBERSHIP_BACKGROUNDS,
  buildApplePass,
  getPassBackground,
  generateApplePass,
} from "@/lib/wallet/apple";

describe("getPassBackground", () => {
  it("uses the default background without a membership", () => {
    expect(getPassBackground(null)).toEqual(DEFAULT_PASS_BACKGROUND);
  });

  it("uses the default background for an unmapped membership", () => {
    expect(getPassBackground("Membresía desconocida")).toEqual(
      DEFAULT_PASS_BACKGROUND,
    );
  });

  it("uses the configured colors for the known memberships", () => {
    expect(getPassBackground("Wilier privilege club")).toEqual(
      DEFAULT_PASS_BACKGROUND,
    );
    expect(getPassBackground("Team black")).toEqual({
      image: "wallet/team-black.png",
      backgroundColor: "rgb(0, 0, 0)",
    });
  });

  it("uses the mapped background for a configured membership", () => {
    const name = "Membresía de prueba";
    MEMBERSHIP_BACKGROUNDS[name] = {
      image: "wallet/test.png",
      backgroundColor: "rgb(1, 2, 3)",
    };
    try {
      expect(getPassBackground(name)).toEqual({
        image: "wallet/test.png",
        backgroundColor: "rgb(1, 2, 3)",
      });
    } finally {
      delete MEMBERSHIP_BACKGROUNDS[name];
    }
  });
});

describe("buildApplePass", () => {
  const build = () =>
    buildApplePass(
      {
        firstName: "Juan",
        lastName: "Perez",
        rut: "12345678-k",
        clubWilierNumber: "42",
        membershipName: "Team black",
        qrToken: "qr-token-de-prueba",
      },
      { passTypeId: "pass.cl.test", teamIdentifier: "TEAMID123" },
    ).props;

  afterEach(() => { vi.unstubAllEnvs(); });

  it("keeps the member's serial and web service in production", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://club.example.cl");
    const props = build();
    expect(props.serialNumber).toBe("12345678-k");
    expect(props.webServiceURL).toBe("https://club.example.cl/api/wallet/apple");
    expect(props.authenticationToken).toBe("qr-token-de-prueba");
    expect(props.logoText).toBeUndefined();
    expect(props.barcodes?.[0].message).toBe("https://club.example.cl/api/verify/qr-token-de-prueba");
  });

  it("cannot replace the real pass in preview", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_BRANCH_URL", "app-git-develop.vercel.app");
    const props = build();
    expect(props.serialNumber).toBe("preview-12345678-k");
    expect(props.webServiceURL).toBeUndefined();
    expect(props.authenticationToken).toBeUndefined();
    expect(props.logoText).toBe("PREVIEW");
    expect(props.barcodes?.[0].message).toBe("https://app-git-develop.vercel.app/api/verify/qr-token-de-prueba");
  });
});

describe("generateApplePass", () => {
  it("throws a clear error when the Apple private key is encrypted and the passphrase is missing", () => {
    expect(() =>
      generateApplePass(
        {
          firstName: "Juan",
          lastName: "Perez",
          rut: "12345678K",
          clubWilierNumber: "42",
          membershipName: "Club Wilier",
          qrToken: "qr-token",
        },
        {
          wwdr: Buffer.from("wwdr"),
          signerCert: Buffer.from("signer-cert"),
          signerKey: Buffer.from(
            "-----BEGIN ENCRYPTED PRIVATE KEY-----\ntest\n-----END ENCRYPTED PRIVATE KEY-----",
          ),
          passTypeId: "pass.com.all4bikers.clubwilier",
          teamIdentifier: "TEAMID123",
        },
      ),
    ).toThrow(/APPLE_PRIVATE_KEY_PASSPHRASE/);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => ({ schema: await import("@/db/schema"), db: {} }));

import { isSimulatorAllowed } from "@/app/dev/wallet/simulator";

describe("isSimulatorAllowed", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it("allows localhost in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isSimulatorAllowed(new Headers({ host: "localhost:3000" }))).toBe(true);
  });

  it("rejects any build", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(isSimulatorAllowed(new Headers({ host: "localhost:3000" }))).toBe(false);
  });

  it("rejects requests that arrive through a tunnel or the network", () => {
    vi.stubEnv("NODE_ENV", "development");
    for (const headers of [
      { host: "demo.trycloudflare.com" },
      { host: "192.168.1.10:3000" },
      { host: "localhost:3000", "cf-ray": "abc" },
    ]) {
      expect(isSimulatorAllowed(new Headers(headers as Record<string, string>))).toBe(false);
    }
  });
});

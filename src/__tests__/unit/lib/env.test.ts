import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canSendApplePush, getAppUrl } from "@/lib/env";

describe("environment", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://club.example.cl");
    vi.stubEnv("VERCEL_BRANCH_URL", "app-git-develop.vercel.app");
    vi.stubEnv("VERCEL_ENV", undefined);
    vi.stubEnv("APPLE_PUSH_ENABLED", undefined);
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  it("uses the branch URL only in preview", () => {
    expect(getAppUrl()).toBe("https://club.example.cl");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(getAppUrl()).toBe("https://club.example.cl");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(getAppUrl()).toBe("https://app-git-develop.vercel.app");
  });

  it("allows Apple pushes in production, or locally when enabled", () => {
    expect(canSendApplePush()).toBe(false);
    vi.stubEnv("APPLE_PUSH_ENABLED", "true");
    expect(canSendApplePush()).toBe(true);
    vi.stubEnv("APPLE_PUSH_ENABLED", undefined);
    vi.stubEnv("VERCEL_ENV", "production");
    expect(canSendApplePush()).toBe(true);
  });

  it("never allows Apple pushes in preview", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("APPLE_PUSH_ENABLED", "true");
    expect(canSendApplePush()).toBe(false);
  });
});

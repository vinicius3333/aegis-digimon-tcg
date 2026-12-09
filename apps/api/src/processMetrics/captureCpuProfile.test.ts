import { describe, expect, it } from "vitest";
import { captureCpuProfile } from "#api/processMetrics/captureCpuProfile";

describe("captureCpuProfile", () => {
  it("returns a main-thread profile that DevTools can open", async () => {
    const profile = await captureCpuProfile(50);
    expect(profile?.nodes.length).toBeGreaterThan(0);
    expect(profile?.endTime).toBeGreaterThan(profile?.startTime ?? Infinity);
  });

  it("refuses a second capture while one is running", async () => {
    const first = captureCpuProfile(50);
    await expect(captureCpuProfile(50)).resolves.toBeUndefined();
    await expect(first).resolves.toBeDefined();
  });
});

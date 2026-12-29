import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("home career preference", () => {
  it("starts shown and remembers the player's choice", async () => {
    const { homeCareerPreference } = await import("@/home/homeCareerPreference");
    expect(homeCareerPreference.isShown()).toBe(true);
    const listener = vi.fn<() => void>();
    homeCareerPreference.subscribe(listener);
    homeCareerPreference.setShown(false);
    expect(listener).toHaveBeenCalledOnce();
    vi.resetModules();
    const reloaded = await import("@/home/homeCareerPreference");
    expect(reloaded.homeCareerPreference.isShown()).toBe(false);
  });
});

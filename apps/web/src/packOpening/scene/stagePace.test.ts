import { beforeEach, describe, expect, it, vi } from "vitest";

async function playFrames({ count, frameSeconds }: { count: number; frameSeconds: number }): Promise<boolean> {
  const { stagePace } = await import("@/packOpening/scene/stagePace");
  for (let frame = 0; frame < count; frame += 1) {
    stagePace.record(frameSeconds);
  }
  return stagePace.getIsSlow();
}

describe("stagePace", () => {
  beforeEach(() => vi.resetModules());

  it("turns slow after one second of long frames, and stays slow", async () => {
    expect(await playFrames({ count: 20, frameSeconds: 0.03 })).toBe(false);
    expect(await playFrames({ count: 20, frameSeconds: 0.03 })).toBe(true);
    expect(await playFrames({ count: 200, frameSeconds: 0.016 })).toBe(true);
  });

  it("judges only the first second", async () => {
    expect(await playFrames({ count: 70, frameSeconds: 0.016 })).toBe(false);
    expect(await playFrames({ count: 200, frameSeconds: 0.05 })).toBe(false);
  });
});

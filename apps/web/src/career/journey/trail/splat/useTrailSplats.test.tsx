import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSplatCloud } from "@/career/journey/trail/splat/loadSplatCloud";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { useSplatClouds } from "@/career/journey/trail/splat/useSplatClouds";
import { useTrailSplats } from "@/career/journey/trail/splat/useTrailSplats";

vi.mock("@/career/journey/trail/splat/loadSplatCloud", () => ({ loadSplatCloud: vi.fn<typeof loadSplatCloud>() }));

const load = vi.mocked(loadSplatCloud);

async function flush() {
  await act(async () => {
    for (let turn = 0; turn < 12; turn += 1) {
      await Promise.resolve();
    }
  });
}

describe("useTrailSplats", () => {
  beforeEach(() => {
    load.mockReset();
    load.mockImplementation(async ({ name }) => ({ count: name.length }) as SplatCloud);
  });

  it("loads the shared files first, then the current region, then its neighbour", async () => {
    const ids = ["drill-tunnel", "native-forest"];
    const { result } = renderHook(() => useTrailSplats(ids));
    await flush();
    expect(load.mock.calls.map(([{ name }]) => name)).toEqual(["trail-kit", "trail-far", ...ids]);
    expect(Object.keys(result.current.regions)).toEqual(ids);
  });

  it("holds two regions at most and drops the one left behind", async () => {
    const { result, rerender } = renderHook(({ ids }) => useTrailSplats(ids), {
      initialProps: { ids: ["drill-tunnel", "native-forest"] },
    });
    await flush();
    rerender({ ids: ["drill-tunnel", "great-canyon"] });
    expect(Object.keys(result.current.regions)).toEqual(["drill-tunnel"]);
    await flush();
    expect(Object.keys(result.current.regions)).toEqual(["drill-tunnel", "great-canyon"]);
    load.mockClear();
    rerender({ ids: ["drill-tunnel", "native-forest"] });
    await flush();
    expect(load.mock.calls.map(([{ name }]) => name)).toEqual(["native-forest"]);
  });

  it("fails during render so that the page can fall back to the list", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    load.mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => {
      try {
        return useSplatClouds(["drill-tunnel"]);
      } catch (error) {
        return error;
      }
    });
    await flush();
    expect(result.current).toEqual(new Error("offline"));
  });
});

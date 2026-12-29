import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CareerLivePack } from "@/career/boosters/CareerLivePack";
import { openingPreference } from "@/career/boosters/openingPreference";
import { motionPreference } from "@/design/motion/motionPreference";

function renderPack() {
  const { container } = render(<CareerLivePack coverUrl="/sets/packs/BT4.webp" />);
  return {
    isMoving: container.querySelector(".career-live-pack")!.hasAttribute("data-moving"),
    hasHighlight: container.querySelector(".career-sheen") !== null,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CareerLivePack", () => {
  it("floats with one moving highlight", () => {
    expect(renderPack()).toEqual({ isMoving: true, hasHighlight: true });
  });

  it("stays still when foil effects are off", () => {
    openingPreference.toggle("foil");
    const pack = renderPack();
    openingPreference.toggle("foil");
    expect(pack).toEqual({ isMoving: false, hasHighlight: false });
  });

  it("stays still under reduced motion", () => {
    vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
    expect(renderPack()).toEqual({ isMoving: false, hasHighlight: false });
  });
});

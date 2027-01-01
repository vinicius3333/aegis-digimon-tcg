import { getCardDefinition } from "@aegis/shared/cards/registry";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CareerBoosters } from "@/career/boosters/CareerBoosters";
import { I18nProvider } from "@/i18n/I18nProvider";

vi.mock("@/game/arena3d/isWebGlAvailable", () => ({ isWebGlAvailable: () => true }));

const pack = ["BT4-001", "BT4-002"].map((cardId) => getCardDefinition(cardId)!);

function renderOpening(packCount: number) {
  const packs = Array.from({ length: packCount }, () => pack);
  const opening = { lots: [{ productId: "BT4", packs }], newPrintingIds: new Set(["BT4-001"]) };
  render(
    <I18nProvider>
      <CareerBoosters opening={opening} owned={{}} onBack={() => undefined} />
    </I18nProvider>,
  );
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("CareerBoosters", () => {
  it("turns flat cards on its own when the 3D stage does not arrive in time", () => {
    renderOpening(1);
    expect(document.querySelector(".career-opening__card")).toBeNull();
    act(() => vi.advanceTimersByTime(4000));
    expect(document.querySelector(".career-opening__card")).not.toBeNull();
    expect(screen.getByText("1 / 2")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("2 / 2")).toBeTruthy();
  });

  it("skips to the results in one press", () => {
    renderOpening(1);
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.click(screen.getByRole("button", { name: "Reveal all" }));
    expect(screen.getByRole("heading", { name: "Cards obtained" })).toBeTruthy();
    expect(screen.getAllByText("NEW")).toHaveLength(1);
  });

  it("sums up a batch without special cards right away", () => {
    renderOpening(3);
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByRole("heading", { name: "Cards obtained" })).toBeTruthy();
    expect(screen.getAllByText("×3")).toHaveLength(2);
  });
});

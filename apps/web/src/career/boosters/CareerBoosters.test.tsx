import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CareerBoosters } from "@/career/boosters/CareerBoosters";
import { I18nProvider } from "@/i18n/I18nProvider";

vi.mock("@/game/arena3d/isWebGlAvailable", () => ({ isWebGlAvailable: () => true }));

const pack = ["BT4-001", "BT4-002"].map((cardId) => getCardDefinition(cardId)!);

function renderOpening(packCount: number) {
  const packs = Array.from({ length: packCount }, () => pack);
  const opening = { scope: CareerScope.JOURNEY.value, productId: "BT4", packs, newCardIds: new Set(["BT4-001"]) };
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
  it("shows the flat card when the 3D stage does not arrive in time", () => {
    renderOpening(1);
    fireEvent.click(screen.getByRole("button", { name: "Open pack" }));
    expect(document.querySelector(".career-opening__card")).toBeNull();
    act(() => vi.advanceTimersByTime(4000));
    expect(document.querySelector(".career-opening__card")).not.toBeNull();
  });

  it("offers all the chosen packs first, and marks the new cards by name", () => {
    renderOpening(2);
    const openAll = screen.getByRole("button", { name: "Open all (2)" });
    expect(openAll.hasAttribute("data-main")).toBe(true);
    expect(screen.getByRole("button", { name: "Open pack" }).hasAttribute("data-main")).toBe(false);
    fireEvent.click(openAll);
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getAllByText("New card")).toHaveLength(2);
  });
});

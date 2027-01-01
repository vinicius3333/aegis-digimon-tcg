import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import { CareerOpeningResults } from "@/career/boosters/CareerOpeningResults";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { I18nProvider } from "@/i18n/I18nProvider";

const [agumon, greymon, metalGreymon] = ["BT1-010", "BT1-015", "BT1-084"].map((id) => getCardDefinition(id)!);
const opening: CareerOpening = {
  lots: [{ productId: "BT5", packs: [[agumon!, greymon!, agumon!, metalGreymon!]] }],
  newPrintingIds: new Set(["BT1-084", "BT1-015"]),
  spareData: 30,
};

type RenderParams = { sealed?: CareerCounts; shownOpening?: CareerOpening; isBusy?: boolean };

function createActions() {
  return {
    onOpen: vi.fn<(packs: readonly CareerPackOrder[]) => void>(),
    onShop: vi.fn<() => void>(),
    onBack: vi.fn<() => void>(),
  };
}

function renderResults({ sealed = {}, shownOpening = opening, isBusy = false }: RenderParams = {}) {
  const actions = createActions();
  render(<CareerOpeningResults opening={shownOpening} owned={{}} sealed={sealed} isBusy={isBusy} {...actions} />, {
    wrapper: I18nProvider,
  });
  act(() => vi.advanceTimersByTime(400));
  return actions;
}

function getCardNames() {
  return within(screen.getByRole("list"))
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label"));
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("CareerOpeningResults", () => {
  it("lists the rarest cards first with their rarity, new tag and copies", () => {
    renderResults();
    expect(screen.getByRole("heading", { name: "Cards obtained" })).toBeTruthy();
    expect(screen.getByText(/^2 new cards · .*30/)).toBeTruthy();
    const names = getCardNames();
    expect(names).toHaveLength(3);
    expect(names[0]).toMatch(/BT1-084, .*New card$/);
    expect(names[1]).toMatch(/BT1-010, .*×2$/);
    fireEvent.click(within(screen.getByRole("list")).getAllByRole("button")[0]!);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("opens up to ten more of the same set, then moves to the next sealed set", () => {
    const same = renderResults({ sealed: { BT4: 3, BT5: 14 } });
    fireEvent.click(screen.getByRole("button", { name: /^Open 10 packs/ }));
    expect(same.onOpen).toHaveBeenCalledWith([{ productId: "BT5", amount: 10 }]);
    cleanup();
    const next = renderResults({ sealed: { BT4: 3, BT5: 0 } });
    fireEvent.click(screen.getByRole("button", { name: /^Open 3 packs/ }));
    expect(next.onOpen).toHaveBeenCalledWith([{ productId: "BT4", amount: 3 }]);
  });

  it("leads to the shop once every pack is open", () => {
    const { onShop, onBack } = renderResults();
    fireEvent.click(screen.getByRole("button", { name: "Buy boosters" }));
    expect(onShop).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("ignores a press left over from the reveal", () => {
    const actions = createActions();
    render(<CareerOpeningResults opening={opening} owned={{}} sealed={{ BT5: 2 }} isBusy={false} {...actions} />, {
      wrapper: I18nProvider,
    });
    fireEvent.click(screen.getByRole("button", { name: /^Open 2 packs/ }));
    expect(actions.onOpen).not.toHaveBeenCalled();
  });

  it("says how many packs stayed sealed after a failure", () => {
    renderResults({ shownOpening: { ...opening, sealedCount: 7 } });
    expect(screen.getByRole("alert").textContent).toMatch(/7/);
  });

  it("filters the cards from one small control", () => {
    renderResults();
    fireEvent.click(screen.getByRole("button", { name: "Sort and filter" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "BT1-015" } });
    fireEvent.click(screen.getByRole("button", { name: "Show 1 cards" }));
    expect(getCardNames()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Sort and filter (1)" })).toBeTruthy();
  });
});

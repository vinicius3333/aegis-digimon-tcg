import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DeckDrawOdds } from "@/screens/deckSimulation/DeckDrawOdds";

const FULL_DECK = { "BT1-009": 4, "BT1-010": 4, "BT1-085": 4, "BT1-090": 2, "BT1-084": 36 };

function renderOdds(main: Record<string, number>) {
  return render(
    <I18nProvider>
      <DeckDrawOdds main={main} />
    </I18nProvider>,
  );
}

describe("DeckDrawOdds", () => {
  afterEach(cleanup);

  it("adds a key card and shows its chance for the opening hand and every turn", () => {
    renderOdds(FULL_DECK);
    fireEvent.change(screen.getByRole("combobox", { name: "Add a key card" }), { target: { value: "BT1-090" } });
    const row = screen.getByRole("row", { name: /Gravity Crush ×2/ });
    expect(within(row).getAllByRole("cell")).toHaveLength(7);
    expect(within(row).getAllByRole("cell")[0]!.textContent).toBe("35%");
    expect(screen.getByText(/Gravity Crush by T3: \d+% now, \d+% with one more copy/)).toBeTruthy();
  });

  it("shows the plain chance of a Level 3 opening with and without a mulligan", () => {
    renderOdds({ "BT1-009": 4, "BT1-010": 4, "BT1-011": 3, "BT1-084": 39 });
    const row = screen.getByRole("row", { name: /Level 3 Digimon ×11/ });
    const openingHand = () => within(row).getAllByRole("cell")[0]!.textContent;
    expect(openingHand()).toBe("93%");
    fireEvent.click(screen.getByRole("checkbox", { name: "Mulligan a hand that misses" }));
    expect(openingHand()).toBe("73%");
  });

  it("does not round a near-certain opening up to 100%", () => {
    renderOdds({ "BT1-009": 35, "BT1-084": 15 });
    const row = screen.getByRole("row", { name: /Level 3 Digimon ×35/ });
    expect(within(row).getAllByRole("cell")[0]!.textContent).toBe(">99%");
  });

  it("does not round a rare combo down to 0%", () => {
    renderOdds({ "BT1-009": 1, "BT1-010": 1, "BT1-085": 1, "BT1-090": 1, "BT1-084": 46 });
    for (const cardId of ["BT1-009", "BT1-010", "BT1-085", "BT1-090"]) {
      fireEvent.change(screen.getByRole("combobox", { name: "Add a key card" }), { target: { value: cardId } });
    }
    const row = screen.getByRole("row", { name: /All key cards/ });
    expect(within(row).getAllByRole("cell")[0]!.textContent).toBe("<1%");
  });

  it("shows 100% when every hand holds the card", () => {
    renderOdds({ "BT1-009": 46, "BT1-084": 4 });
    const row = screen.getByRole("row", { name: /Level 3 Digimon ×46/ });
    expect(within(row).getAllByRole("cell")[0]!.textContent).toBe("100%");
  });

  it("moves the one-more-copy comparison to the turn the player picks", () => {
    renderOdds(FULL_DECK);
    fireEvent.change(screen.getByRole("combobox", { name: "Add a key card" }), { target: { value: "BT1-090" } });
    fireEvent.click(screen.getByRole("button", { name: "T5" }));
    expect(screen.getByRole("button", { name: "T5" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Gravity Crush by T5:/)).toBeTruthy();
  });

  it("removes a key card when its chip is pressed", () => {
    renderOdds(FULL_DECK);
    fireEvent.change(screen.getByRole("combobox", { name: "Add a key card" }), { target: { value: "BT1-090" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove Gravity Crush from key cards" }));
    expect(screen.queryByRole("row", { name: /Gravity Crush/ })).toBeNull();
    expect(screen.getByText("Pick key cards to see your chance to have them by each turn.")).toBeTruthy();
  });
});

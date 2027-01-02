import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerStarterShelf } from "@/career/shop/CareerStarterShelf";
import { I18nProvider } from "@/i18n/I18nProvider";

const newcomer: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 0,
  victories: [],
  goals: [],
  collection: { cards: {}, packs: {}, decks: [] },
  missions: [],
  choice: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 0,
  roguelike: null,
  lastReward: null,
};

function renderStarters(profile: CareerProfile) {
  const onBuy = vi.fn<(starter: CareerShopStarter) => void>();
  const onReplay = vi.fn<(starter: CareerShopStarter) => void>();
  render(
    <I18nProvider>
      <CareerStarterShelf profile={profile} busy={false} onBuy={onBuy} onReplay={onReplay} />
    </I18nProvider>,
  );
  return { onBuy, onReplay };
}

afterEach(cleanup);

it("says how many Bits are missing for a deck", () => {
  renderStarters({ ...newcomer, bits: careerEconomy.starterPrice - 200 });
  const button = screen.getByRole<HTMLButtonElement>("button", { name: /200.*: Cocytus Blue$/ });
  expect(button.disabled).toBe(true);
});

it("keeps a bought deck in its place, ready to open again", () => {
  const { onReplay } = renderStarters({ ...newcomer, starters: ["agumon", "ST5"] });
  const decks = screen.getAllByRole("listitem");
  expect(decks.map((deck) => deck.querySelector("small")?.textContent)).toEqual([
    "ST-6",
    "ST-5",
    "ST-4",
    "ST-3",
    "ST-2",
    "ST-1",
  ]);
  expect(within(decks[1]!).getByText("Owned")).toBeTruthy();
  fireEvent.click(within(decks[1]!).getByRole("button", { name: "Watch again: Machine Black" }));
  expect(onReplay).toHaveBeenCalledExactlyOnceWith("ST5");
});

it("sells a deck to a player with enough Bits and no victories", () => {
  const { onBuy } = renderStarters({ ...newcomer, bits: careerEconomy.starterPrice });
  fireEvent.click(screen.getByRole("button", { name: /^Buy: 1,000 Bits: Cocytus Blue$/ }));
  expect(onBuy).toHaveBeenCalledExactlyOnceWith("gabumon");
});

it("shows the whole deck before the purchase, and sells it from there", () => {
  const { onBuy } = renderStarters({ ...newcomer, bits: careerEconomy.starterPrice });
  fireEvent.click(screen.getByRole("button", { name: "Deck list: Cocytus Blue" }));
  const view = within(screen.getByRole("dialog", { name: "Cocytus Blue" }));
  expect(document.querySelector(".deck-builder-page")?.hasAttribute("data-read-only")).toBe(true);
  fireEvent.click(view.getByRole("button", { name: /^Buy: 1,000 Bits/ }));
  expect(onBuy).toHaveBeenCalledExactlyOnceWith("gabumon");
});

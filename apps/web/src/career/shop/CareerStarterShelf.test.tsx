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
  mergedSeason: null,
  lastMatch: null,
  challenges: [],
  lastReward: null,
};

function renderStarters(profile: CareerProfile) {
  const onBuy = vi.fn<(starter: CareerShopStarter) => void>();
  render(
    <I18nProvider>
      <CareerStarterShelf
        profile={profile}
        busy={false}
        onBuy={onBuy}
        onReplay={vi.fn<(starter: CareerShopStarter) => void>()}
      />
    </I18nProvider>,
  );
  return { onBuy };
}

afterEach(cleanup);

it("lists the decks for sale first, and says how many Bits are missing for the others", () => {
  renderStarters({ ...newcomer, bits: careerEconomy.starterPrice - 200 });
  expect(screen.getAllByText("Owned")).toHaveLength(1);
  expect(within(screen.getAllByRole("listitem").at(-1)!).getByText("Owned")).toBeTruthy();
  const button = screen.getByRole<HTMLButtonElement>("button", { name: /200.*: Cocytus Blue$/ });
  expect(button.disabled).toBe(true);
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

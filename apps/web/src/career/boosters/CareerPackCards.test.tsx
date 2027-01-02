import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { CareerPackCards } from "@/career/boosters/CareerPackCards";
import { I18nProvider } from "@/i18n/I18nProvider";

const cards = ["BT1-010", "BT1-086", "BT1-114", "BT1-011"].map((id) => getCardDefinition(id)!);

beforeEach(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

type PickParams = { label: string; option: string | RegExp };

function pick({ label, option }: PickParams) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: label }), { key: "Enter" });
  fireEvent.keyDown(screen.getByRole("option", { name: option }), { key: "Enter" });
}

function getVisibleCards() {
  return within(screen.getByRole("list"))
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label")?.match(/BT1-\d+/)?.[0]);
}

it("sorts booster printings and combines rarity, color and name or number", () => {
  render(<CareerPackCards cards={cards} owned={{ "BT1-010": 1 }} />, { wrapper: I18nProvider });
  expect(getVisibleCards()).toEqual(["BT1-010", "BT1-011", "BT1-086", "BT1-114"]);
  pick({ label: "Sort", option: "Rarity" });
  expect(getVisibleCards()[0]).toBe("BT1-114");
  fireEvent.click(screen.getByRole("button", { name: "Name or code" }));
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "agumon" } });
  expect(getVisibleCards()).toEqual(["BT1-010", "BT1-011"]);
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  pick({ label: "Rarity", option: /^R ·/ });
  fireEvent.click(screen.getByRole("button", { name: "Red: 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Show 1 cards" }));
  expect(getVisibleCards()).toEqual(["BT1-010"]);
  fireEvent.change(search, { target: { value: "BT1-086" } });
  expect(screen.getByText("No matching cards.")).toBeTruthy();
  fireEvent.change(search, { target: { value: "bt1-010" } });
  expect(getVisibleCards()).toEqual(["BT1-010"]);
});

it("keeps the deck order and marks the added cards when a starter opens", () => {
  const opened = [cards[1]!, cards[0]!];
  const counts = { "BT1-086": 2, "BT1-010": 4 };
  render(<CareerPackCards cards={opened} owned={counts} deckCounts={counts} newCardIds={new Set(["BT1-010"])} />, {
    wrapper: I18nProvider,
  });
  expect(getVisibleCards()).toEqual(["BT1-086", "BT1-010"]);
  pick({ label: "Sort", option: "Name" });
  expect(getVisibleCards()).toEqual(["BT1-010", "BT1-086"]);
  pick({ label: "Sort", option: "Original order" });
  expect(getVisibleCards()).toEqual(["BT1-086", "BT1-010"]);
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  fireEvent.click(screen.getByRole("button", { name: "New card" }));
  fireEvent.click(screen.getByRole("button", { name: "Show 1 cards" }));
  expect(getVisibleCards()).toEqual(["BT1-010"]);
  expect(screen.getAllByText("New card")).toHaveLength(1);
});

it.each([CareerShopStarter.ST14, CareerShopStarter.ST22, CareerShopStarter.ST26])(
  "filters promo printings in $value",
  (starter) => {
    const counts = Object.fromEntries([...starter.main, ...starter.eggs]);
    const contents = Object.keys(counts).map((id) => getCardDefinition(id)!);
    const promos = contents.filter(({ rarity }) => rarity === CareerCardCost.PROMO.value);
    render(<CareerPackCards cards={contents} owned={counts} deckCounts={counts} />, { wrapper: I18nProvider });
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    pick({ label: "Rarity", option: "P · Promo" });
    fireEvent.click(screen.getByRole("button", { name: `Show ${promos.length} cards` }));
    const list = within(screen.getByRole("list"));
    expect(list.getAllByRole("button")).toHaveLength(promos.length);
    for (const { cardId } of promos) {
      expect(list.getByRole("button", { name: new RegExp(cardId) })).toBeTruthy();
    }
  },
);

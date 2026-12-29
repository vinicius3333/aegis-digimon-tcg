import { expect, it } from "vitest";
import { CareerDeckOrder } from "@/career/decks/CareerDeckOrder";
import type { CareerDeckSourceEntry } from "@/career/decks/CareerDeckSourceEntry";
import { sortCareerDeckEntries } from "@/career/decks/sortCareerDeckEntries";

type EntryParams = { name: string; ownedCount: number; releaseDate?: string };

function createEntry({ name, ownedCount, releaseDate }: EntryParams): CareerDeckSourceEntry {
  return {
    deck: { id: name, name, mainDeck: [], eggDeck: [], blurb: "", color: "Red" },
    ownedCount,
    ownedLabel: `${ownedCount}/50`,
    newestSet: releaseDate ? { set: "BT1", releaseDate } : undefined,
  };
}

const entries = [
  createEntry({ name: "No known set", ownedCount: 50 }),
  createEntry({ name: "Old and owned", ownedCount: 40, releaseDate: "2021-01-01" }),
  createEntry({ name: "New B", ownedCount: 10, releaseDate: "2025-01-01" }),
  createEntry({ name: "New A", ownedCount: 10, releaseDate: "2025-01-01" }),
  createEntry({ name: "New and owned", ownedCount: 40, releaseDate: "2025-01-01" }),
];

function listNames(order: CareerDeckOrder) {
  return sortCareerDeckEntries({ entries, order }).map(({ deck }) => deck.name);
}

it("puts the newest sets first, then the most owned, then the name", () => {
  expect(listNames(CareerDeckOrder.NEWEST.value)).toEqual([
    "New and owned",
    "New A",
    "New B",
    "Old and owned",
    "No known set",
  ]);
});

it("puts the most owned first, then the newest sets, then the name", () => {
  expect(listNames(CareerDeckOrder.OWNED.value)).toEqual([
    "No known set",
    "New and owned",
    "Old and owned",
    "New A",
    "New B",
  ]);
});

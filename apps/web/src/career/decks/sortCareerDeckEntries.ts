import { CareerDeckOrder } from "@/career/decks/CareerDeckOrder";
import type { CareerDeckSourceEntry } from "@/career/decks/CareerDeckSourceEntry";

type Params = { entries: readonly CareerDeckSourceEntry[]; order: CareerDeckOrder };

function compareNewest(first: CareerDeckSourceEntry, second: CareerDeckSourceEntry): number {
  return (second.newestSet?.releaseDate ?? "").localeCompare(first.newestSet?.releaseDate ?? "");
}

function compareOwned(first: CareerDeckSourceEntry, second: CareerDeckSourceEntry): number {
  return second.ownedCount - first.ownedCount;
}

export function sortCareerDeckEntries({ entries, order }: Params): CareerDeckSourceEntry[] {
  const [compareFirst, compareNext] =
    order === CareerDeckOrder.OWNED.value ? [compareOwned, compareNewest] : [compareNewest, compareOwned];
  return [...entries].sort(
    (first, second) =>
      compareFirst(first, second) || compareNext(first, second) || first.deck.name.localeCompare(second.deck.name),
  );
}

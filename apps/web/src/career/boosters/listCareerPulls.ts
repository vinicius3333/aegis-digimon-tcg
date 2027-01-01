import type { CareerOpening } from "@/career/boosters/CareerOpening";
import type { CareerPull } from "@/career/boosters/CareerPull";
import { isCareerAlternateArt } from "@/career/boosters/isCareerAlternateArt";
import { getPackCardKey } from "@/packOpening/getPackCardKey";

type Params = Pick<CareerOpening, "lots" | "newPrintingIds">;

export function listCareerPulls({ lots, newPrintingIds }: Params): CareerPull[] {
  const pulls = new Map<string, CareerPull>();
  for (const { productId, packs } of lots) {
    for (const card of packs.flat()) {
      const key = getPackCardKey(card);
      const isAlternate = isCareerAlternateArt({ card, productId });
      const id = `${key}:${card.rarity}:${isAlternate}`;
      const copies = (pulls.get(id)?.copies ?? 0) + 1;
      pulls.set(id, { ...card, copies, isNew: newPrintingIds.has(key), isAlternate });
    }
  }
  return [...pulls.values()];
}

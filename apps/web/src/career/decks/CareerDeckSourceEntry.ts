import type { getCareerNewestSet } from "@aegis/shared/career/getCareerNewestSet";
import type { DeckListing } from "@/game/decks";

export type CareerDeckSourceEntry = {
  deck: DeckListing;
  ownedCount: number;
  ownedLabel: string;
  newestSet: ReturnType<typeof getCareerNewestSet>;
};

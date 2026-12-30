import type { CareerTradeCard } from "@/career/friends/CareerTradeCard";

type Params = { card: CareerTradeCard; other: CareerTradeCard };

export function isEvenCareerTrade({ card, other }: Params): boolean {
  return card.value === other.value && card.printingId !== other.printingId;
}

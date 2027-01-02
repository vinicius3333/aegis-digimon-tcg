import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import type { CareerPackLot } from "@/career/boosters/CareerPackLot";

export type CareerReveal = CareerPackLot & {
  cards: readonly PackCard[];
  revealCount: number;
  special: PackCard | undefined;
};

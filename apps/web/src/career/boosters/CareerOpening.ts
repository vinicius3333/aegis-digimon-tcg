import type { CareerScope } from "@aegis/shared/career/CareerScope";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";

export type CareerOpening = {
  scope: CareerScope;
  productId: string;
  packs: readonly PackCard[][];
  newCardIds: ReadonlySet<string>;
};

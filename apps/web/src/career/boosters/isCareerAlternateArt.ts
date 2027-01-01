import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";

type Params = { card: PackCard; productId: string };

export function isCareerAlternateArt({ card, productId }: Params): boolean {
  const { artId, cardId } = card;
  if (!artId || artId === cardId) {
    return false;
  }
  return !findBoosterProduct(productId)?.printings.some((printing) => printing.artId === artId);
}

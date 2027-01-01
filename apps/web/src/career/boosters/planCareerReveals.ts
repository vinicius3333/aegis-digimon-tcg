import { BOOSTER_PACK_CARD_COUNT } from "@aegis/shared/packOpening/BoosterPackSlots";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import type { CareerPackLot } from "@/career/boosters/CareerPackLot";
import type { CareerReveal } from "@/career/boosters/CareerReveal";
import { getCareerPullRank } from "@/career/boosters/getCareerPullRank";
import { isCareerAlternateArt } from "@/career/boosters/isCareerAlternateArt";
import { isCareerSpecialPull } from "@/career/boosters/isCareerSpecialPull";

const MAXIMUM_REVEALS = 8;

export function planCareerReveals(lots: readonly CareerPackLot[]): CareerReveal[] {
  const isAlone = lots.length === 1 && lots[0]!.packs.length === 1;
  return lots.map((lot) => {
    const { productId } = lot;
    const drawn = lot.packs.flat();
    const describe = (card: PackCard) => ({
      rarity: card.rarity,
      isAlternate: isCareerAlternateArt({ card, productId }),
    });
    const specials = drawn
      .filter((card) => isCareerSpecialPull(describe(card)))
      .sort((a, b) => getCareerPullRank(describe(a)) - getCareerPullRank(describe(b)));
    const special = specials.at(-1);
    if (isAlone) {
      return { ...lot, cards: drawn, revealCount: drawn.length, special };
    }
    const revealed = specials.slice(-MAXIMUM_REVEALS);
    const others = drawn.filter((card) => !specials.includes(card));
    return {
      ...lot,
      cards: [...revealed, ...others.slice(0, BOOSTER_PACK_CARD_COUNT - revealed.length)],
      revealCount: revealed.length,
      special,
    };
  });
}

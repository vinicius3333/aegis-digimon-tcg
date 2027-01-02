import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { getCareerPackPool } from "@aegis/shared/career/getCareerPackPool";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { drawBoosterPack } from "@aegis/shared/packOpening/drawBoosterPack";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { getPackCardRarity } from "@aegis/shared/packOpening/getPackCardRarity";
import { CareerError } from "#api/career/CareerError";
import { countCareerCards } from "#api/career/countCareerCards";

type Params = {
  productId: string;
  amount: number;
  owned: CareerCounts;
  random: () => number;
};

type PickParams = {
  card: PackCard;
  pool: readonly PackCard[];
  copies: CareerCounts;
  inPack: CareerCounts;
  random: () => number;
};

function pickRegularCard({ card, pool, copies, inPack, random }: PickParams): PackCard {
  const otherPulls = inPack[card.cardId]! - 1;
  const count = (copies[card.cardId] ?? 0) + otherPulls;
  if (count === 0) {
    return card;
  }
  const available = pool.filter((entry) => entry.rarity === card.rarity && !inPack[entry.cardId]);
  const missing = available.filter((entry) => !copies[entry.cardId]);
  if (missing.length > 0) {
    return missing[Math.floor(random() * missing.length)]!;
  }
  if (count >= card.maxCountInDeck) {
    const useful = available.filter((entry) => (copies[entry.cardId] ?? 0) < entry.maxCountInDeck);
    return useful[Math.floor(random() * useful.length)] ?? card;
  }
  return card;
}

export function drawCareerPacks({ productId, amount, owned, random }: Params): PackCard[][] {
  const product = findBoosterProduct(productId);
  if (!product) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  const cards = getCareerPackPool(product);
  const pool = cards
    .filter((card) => !card.artId)
    .map((card) => ({
      ...card,
      rarity: getPackCardRarity({ card, setId: productId }),
    }));
  const copies = { ...owned };
  return Array.from({ length: amount }, () => {
    const pack = drawBoosterPack({ setId: productId, cards, random });
    const inPack = countCareerCards(pack.map(({ cardId }) => cardId));
    const chosen = pack.map((card) => {
      if (card.artId) {
        return card;
      }
      const picked = pickRegularCard({ card, pool, copies, inPack, random });
      if (picked.cardId !== card.cardId) {
        inPack[card.cardId] = inPack[card.cardId]! - 1;
        inPack[picked.cardId] = 1;
      }
      return picked;
    });
    for (const { cardId } of chosen) {
      copies[cardId] = (copies[cardId] ?? 0) + 1;
    }
    return chosen;
  });
}

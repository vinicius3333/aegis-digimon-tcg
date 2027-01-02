import { getCareerDismantleSnapshot } from "@aegis/shared/career/getCareerDismantleSnapshot";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import type { CareerCollection, CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import { careerApi } from "@/career/careerApi";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Params = { requiresDeckSlot?: boolean; run: RunCareerAction; onNotice: (message: string) => void };

type DismantleParams = { cards: CareerCounts; collection: CareerCollection };
type CreateAllParams = { cards: CareerCounts; owned: CareerCounts };
type CreateParams = { cardId: string; amount: number; owned: number };

export function useCareerCrafting({ run, onNotice, requiresDeckSlot }: Params) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();

  async function craft({ cards, owned }: CreateAllParams) {
    const expectedOwned = Object.fromEntries(Object.keys(cards).map((id) => [id, owned[id] ?? 0]));
    return run(() => careerApi.craftCards({ cards, expectedOwned, ...(requiresDeckSlot && { requiresDeckSlot }) }));
  }

  async function create({ cardId, amount, owned }: CreateParams): Promise<boolean> {
    if (amount > 1) {
      return createAll({ cards: { [cardId]: amount }, owned: { [cardId]: owned } });
    }
    if (!(await craft({ cards: { [cardId]: 1 }, owned: { [cardId]: owned } }))) {
      return false;
    }
    onNotice(t("career.card.created", { name: getCardName(cardId) }));
    return true;
  }

  async function createAll({ cards, owned }: CreateAllParams): Promise<boolean> {
    if (await craft({ cards, owned })) {
      const count = Object.values(cards).reduce((sum, amount) => sum + amount, 0);
      onNotice(t("career.decks.allCreated", { count: count.toLocaleString(locale) }));
      return true;
    }
    return false;
  }

  async function dismantle({ cards, collection }: DismantleParams): Promise<boolean> {
    const expectedOwned = getCareerDismantleSnapshot({
      printings: getCareerPrintings(collection),
      printingIds: Object.keys(cards),
    });
    if (!(await run(() => careerApi.dismantleCards({ cards, expectedOwned })))) {
      return false;
    }
    const value = Object.entries(cards).reduce(
      (sum, [cardId, count]) => sum + count * (getCareerDismantleValue({ cardId }) ?? 0),
      0,
    );
    onNotice(t("career.lab.received", { value: value.toLocaleString(locale) }));
    return true;
  }

  return { create, createAll, dismantle };
}

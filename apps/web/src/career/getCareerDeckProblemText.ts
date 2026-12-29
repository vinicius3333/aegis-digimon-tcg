import type { CareerCounts, CareerDeck } from "@aegis/shared/career/CareerContracts";
import { CareerDeckProblem } from "@aegis/shared/career/CareerDeckProblem";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import type { Translate } from "@/i18n/translationTypes";

const NAMED_CARDS = 3;

type Params = {
  deck: Pick<CareerDeck, "mainDeck" | "eggDeck">;
  owned: CareerCounts;
  format: DeckFormat;
  t: Translate;
  getCardName: (cardId: string) => string;
};

export function getCareerDeckProblemText({ deck, owned, format, t, getCardName }: Params): string | undefined {
  const result = getCareerDeckProblem({ deck, owned, format });
  if (!result) {
    return undefined;
  }
  const names = [...new Set(result.cardIds.map(getCardName))];
  const cards = names.slice(0, NAMED_CARDS).join(", ") + (names.length > NAMED_CARDS ? "…" : "");
  switch (result.problem) {
    case CareerDeckProblem.MISSING_CARDS.value:
      return t("career.deck.missing");
    case CareerDeckProblem.WRONG_SIZE.value:
      return t("career.deck.size");
    case CareerDeckProblem.OUTSIDE_POOL.value:
      return format === "standard"
        ? t("career.deck.bannedNow", { cards })
        : t("career.deck.newer", { set: format, cards });
    case CareerDeckProblem.BANNED.value:
      return format === "standard"
        ? t("career.deck.bannedNow", { cards })
        : t("career.deck.banned", { set: format, cards });
  }
}

import type { CustomSetCard } from "@aegis/shared/customCards/CustomSetContracts";
import { getCustomCardColorRank } from "@aegis/shared/customCards/getCustomCardColorRank";
import { getCustomCardKindRank } from "@aegis/shared/customCards/getCustomCardKindRank";
import { CardListOrder } from "@/customCards/lab/workspace/CardListOrder";
import type { CardListView } from "@/customCards/lab/workspace/CardListView";
import { hasNoPrintedLevel } from "@/customCards/lab/workspace/hasNoPrintedLevel";

type Card = Pick<CustomSetCard, "cardNumber" | "facts">;
type Params<ListedCard> = { cards: readonly ListedCard[]; view: CardListView };

const nameCollator = new Intl.Collator("en", { numeric: true });

const compareByOrder: Record<CardListOrder, (first: Card, second: Card) => number> = {
  [CardListOrder.NUMBER.value]: () => 0,
  [CardListOrder.NAME.value]: (first, second) => nameCollator.compare(first.facts.name, second.facts.name),
  [CardListOrder.COLOR.value]: (first, second) =>
    getCustomCardColorRank(first.facts.colors) - getCustomCardColorRank(second.facts.colors),
  [CardListOrder.LEVEL.value]: (first, second) => getLevelRank(first) - getLevelRank(second),
  [CardListOrder.KIND.value]: (first, second) =>
    getCustomCardKindRank(first.facts.kind) - getCustomCardKindRank(second.facts.kind),
};

export function arrangeSetCards<ListedCard extends Card>({ cards, view }: Params<ListedCard>): ListedCard[] {
  const compare = compareByOrder[view.order];
  return cards
    .filter((card) => isCardInView({ card, view }))
    .sort((first, second) => compare(first, second) || first.cardNumber - second.cardNumber);
}

function isCardInView({ card: { facts }, view: { color, kind, level } }: { card: Card; view: CardListView }): boolean {
  const hasLevel = level === "none" ? hasNoPrintedLevel(facts) : facts.level === level;
  return (
    (color === undefined || facts.colors.includes(color)) &&
    (kind === undefined || facts.kind === kind) &&
    (level === undefined || hasLevel)
  );
}

function getLevelRank({ facts: { level } }: Card): number {
  return level ?? Number.MAX_SAFE_INTEGER;
}

import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import { getCareerReservedCopies } from "@aegis/shared/career/getCareerReservedCopies";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import type { CareerCounts, CareerDeck } from "@aegis/shared/career/CareerContracts";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CareerHeap } from "@/career/lab/CareerHeap";
import { COLOR_KEYS, colorKey, type ColorName } from "@/design/theme";

type Params = {
  owned: CareerCounts;
  decks: readonly CareerDeck[];
  alternateArts?: CareerCounts;
  selected?: CareerCounts;
};

type HeapParams = { id: string; color?: ColorName; cards: CareerCounts };

const SPARE_ID = "spare";

function createHeap({ id, color, cards }: HeapParams): CareerHeap {
  const entries = Object.entries(cards);
  return {
    id,
    color,
    cards,
    count: entries.reduce((sum, [, count]) => sum + count, 0),
    value: entries.reduce((sum, [cardId, count]) => sum + count * (getCareerDismantleValue({ cardId }) ?? 0), 0),
  };
}

export function listCareerHeaps({ owned, decks, alternateArts, selected = {} }: Params): CareerHeap[] {
  const reserved = getCareerReservedCopies(decks);
  const printings = getCareerPrintings({ cards: owned, alternateArts });
  const remaining = { ...owned };
  for (const [id, amount] of Object.entries(selected)) {
    const cardId = getCareerBaseCardId(id);
    remaining[cardId] = (remaining[cardId] ?? 0) - amount;
  }
  const spare: CareerCounts = {};
  const unused = new Map<ColorName, CareerCounts>();
  for (const [cardId, count] of Object.entries(remaining)) {
    const card = getCardDefinition(cardId);
    if (!card || count === 0 || getCareerDismantleValue({ cardId }) === undefined) {
      continue;
    }
    const normal = (printings[cardId] ?? 0) - (selected[cardId] ?? 0);
    const extras = Math.min(normal, Math.max(0, count - Math.max(card.maxCountInDeck, reserved[cardId] ?? 0)));
    if (extras > 0) {
      spare[cardId] = extras;
    }
    if (!reserved[cardId] && normal > extras) {
      const color = colorKey(card.colors[0]);
      const group = unused.get(color) ?? {};
      group[cardId] = normal - extras;
      unused.set(color, group);
    }
  }
  const heaps = [
    createHeap({ id: SPARE_ID, cards: spare }),
    ...COLOR_KEYS.map((color) => createHeap({ id: color, color, cards: unused.get(color) ?? {} })),
  ];
  return heaps.filter((heap) => heap.count > 0);
}

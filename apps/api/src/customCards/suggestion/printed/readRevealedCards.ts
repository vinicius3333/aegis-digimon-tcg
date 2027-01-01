import type { RevealAddAction } from "@aegis/shared/effects/ir/actions/reveal";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { revealedCard } from "#api/customCards/suggestion/printed/revealedCard";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Slot = RevealAddAction["add"][number];
type Params = { cards: FoldedClause; previous: Slot | undefined };
type Listed = Pick<Slot, "filter" | "count" | "upTo" | "orFilters">;

const item = String.raw`(?<joiner>,or | or |,and | and |,)?(?<card>${revealedCard}|(?<=or |,)\{cards\})`;

export function readRevealedCards({ cards, previous }: Params): Listed[] | undefined {
  const items = readItems(cards);
  const joiners = items.map(({ joiner }) => joiner.replace(/[ ,]/g, ""));
  const hasOr = joiners.includes("or");
  const hasComma = items.some(({ joiner }) => joiner === ",");
  if (hasOr && hasComma && joiners.includes("and")) {
    return undefined;
  }
  const [only] = items;
  if (only?.card.text.startsWith("# of each ")) {
    return items.length === 1 ? readEach(only.card) : undefined;
  }
  const slots: Listed[] = [];
  for (const [position, { card }] of items.entries()) {
    const isListed = hasOr || card.text === "{cards}";
    const isEither = position > 0 && (joiners[position] === "or" || (isListed && joiners[position] === ""));
    const slot = readCard({ card, next: items[position + 1]?.card, known: slots.at(-1) ?? previous, isEither });
    const last = slots.at(-1) as Slot | undefined;
    if (!slot || (isEither && (last?.count !== 1 || slot.count !== 1))) {
      return undefined;
    }
    if (isEither && last) {
      last.orFilters = [...(last.orFilters ?? []), slot.filter];
    } else {
      slots.push(slot);
    }
  }
  return slots;
}

function readItems(cards: FoldedClause): { joiner: string; card: FoldedClause }[] {
  return [...cards.text.matchAll(new RegExp(item, "g"))].flatMap(({ index, groups }) => {
    const start = index + (groups?.joiner?.length ?? 0);
    const pattern = new RegExp(`^(?:.{${start}})(?<card>.{${groups?.card?.length ?? 0}})`);
    const card = matchFoldedClause({ clause: cards, pattern })?.card;
    return card ? [{ joiner: groups?.joiner ?? "", card }] : [];
  });
}

function readEach({ values, filters }: FoldedClause): Listed[] | undefined {
  const names = filters.flatMap(({ nameOrTrait = [], ...others }) =>
    Object.keys(others).length > 0 || nameOrTrait.some(({ match }) => match !== "nameExact")
      ? [undefined]
      : nameOrTrait.flatMap(({ tokens }) => tokens),
  );
  const known = names.filter((name) => name !== undefined);
  return values[0] === 1 && known.length === names.length
    ? known.map((name) => ({ filter: { nameOrTrait: [{ tokens: [name], match: "nameExact" }] }, count: 1 }))
    : undefined;
}

type CardParams = {
  card: FoldedClause;
  next: FoldedClause | undefined;
  known: Pick<Slot, "filter" | "orFilters"> | undefined;
  isEither: boolean;
};

function readCard({ card, next, known, isEither }: CardParams): Listed | undefined {
  const { text, values, filters } = card;
  const isAll = text.startsWith("all");
  const count = isAll ? "all" : isEither && text === "{cards}" ? 1 : getPrintedCount(card);
  const filter = getCardFilter({ text, values, own: filters[0], next: next?.filters[0], known: known?.filter });
  const orFilters = text.includes(" such") ? known?.orFilters : undefined;
  return filter && count !== undefined && (count === "all" || count > 0) && !(orFilters && (filters[0] || isEither))
    ? {
        filter: text.includes(" differently colored ") ? { ...filter, differentColors: true } : filter,
        count,
        ...(orFilters && { orFilters: [...orFilters] }),
        ...(text.startsWith("up to") && { upTo: true }),
      }
    : undefined;
}

type FilterParams = Pick<FoldedClause, "text" | "values"> & Record<"own" | "next" | "known", Filter | undefined>;

function getCardFilter({ text, values, own, next, known }: FilterParams): Filter | undefined {
  if (text.includes(" such")) {
    return known && { ...known, ...own };
  }
  if (own || /cards?$/.test(text)) {
    return own ?? {};
  }
  if (text.endsWith(" trait")) {
    return { nameOrTrait: [{ tokens: values.slice(1).map(String), match: "trait" }] };
  }
  const isLevel = values.length > 1;
  return next?.[isLevel ? "levels" : "colors"]
    ? { ...next, ...(isLevel ? { levels: [Number(values[1])] } : { colors: [getColor(text.slice("# ".length))] }) }
    : undefined;
}

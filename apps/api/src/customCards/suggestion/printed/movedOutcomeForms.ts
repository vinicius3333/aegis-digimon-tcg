import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import type { EffectOutcome } from "#api/customCards/suggestion/printed/readEffectOutcome";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

const printedKeys: ReadonlySet<string> = new Set(["colors", "kind", "levels", "nameOrTrait"]);

const returnedCard = "returnedCard";

export const movedOutcomeForms: readonly PrintedForm<EffectOutcome>[] = [
  [
    /^(?:an? (?<rival>opponent's )?(?<cards>\{cards\}) (?:was|is) deleted by this effect|this effect deleted an? (?<owner>opponent's )?(?<deleted>\{cards\}))$/,
    ({ cards, deleted, rival, owner }) =>
      getDeletedOutcome({ cards: cards ?? deleted, isRival: (rival ?? owner) !== undefined }),
  ],
  [
    /^(?:an? (?<cards>\{cards\}) (?:was|is) returned by this effect|this effect returned an? (?<returned>\{cards\}))$/,
    ({ cards, returned }) => {
      const [filter, ...others] = (cards ?? returned)?.filters ?? [];
      return filter && others.length === 0 && isPrintedLook(filter)
        ? {
            condition: { kind: "bindingContains", ref: returnedCard, filter },
            kinds: ["Return"],
            bindResultAs: returnedCard,
          }
        : undefined;
    },
  ],
];

type Params = { cards: FoldedClause | undefined; isRival: boolean };

function getDeletedOutcome({ cards, isRival }: Params): EffectOutcome | undefined {
  const [filter, ...others] = cards?.filters ?? [];
  if (!filter || others.length > 0) {
    return undefined;
  }
  const seat = isRival && { seat: "opponent" as const };
  const { dp, ...looks } = filter;
  if (dp) {
    return Object.keys(looks).join() === "kind" && dp.op === "gte" && dp.value !== undefined
      ? { condition: { kind: "lastTargetDpAtLeast", value: dp.value }, kinds: ["Delete"], ...seat }
      : undefined;
  }
  return isPrintedLook(looks)
    ? {
        condition: {
          kind: "lastDeletedMatchesFilter",
          filter: { ...looks, controller: isRival ? "opponent" : "any" },
        },
        kinds: ["Delete"],
        ...seat,
      }
    : undefined;
}

function isPrintedLook(filter: Filter): boolean {
  const keys = Object.keys(filter);
  return keys.some((key) => key !== "kind") && keys.every((key) => printedKeys.has(key));
}

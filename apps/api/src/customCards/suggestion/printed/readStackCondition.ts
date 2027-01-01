import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const self = "(?:this digimon|it)";
const own = "(?:this digimon's|its)";
const under = "(?:under (?:this (?:digimon|tamer)|it)|in (?:this digimon's|its) digivolution cards)";
const colors = "red|blue|yellow|green|black|purple|white";

const forms: readonly PrintedForm<Condition>[] = [
  [
    new RegExp(
      `^(?:${self} has (?<held>#) digivolution cards?|the number of ${own} digivolution cards is (?<count>#))$`,
    ),
    ({ held, count }) => {
      const value = getPrintedCount(held ?? count);
      return value === undefined ? undefined : { kind: "selfDigivolutionCountExactly", value };
    },
  ],
  [
    new RegExp(`^${self} has (?<count>#) or more digivolution (?<cards>\\{cards\\})$`),
    ({ count: least, cards }) => {
      const count = getPrintedCount(least);
      const [filter] = cards?.filters ?? [];
      return count === undefined || !filter ? undefined : { kind: "selfDigivolutionStackCountAtLeast", filter, count };
    },
  ],
  [
    new RegExp(`^${self} has (?<count>#) or more colors in its digivolution cards$`),
    ({ count }) => {
      const value = getPrintedCount(count);
      return value === undefined ? undefined : { kind: "selfDigivolutionStackDistinctColorCount", op: "gte", value };
    },
  ],
  [
    /^this digimon has (?<count>#) or more cards with different names in its digivolution cards$/,
    ({ count }) => {
      const value = getPrintedCount(count);
      return value === undefined ? undefined : { kind: "selfDigivolutionStackDistinctNameCount", op: "gte", value };
    },
  ],
  [
    /^(?:the (?<cards>\{cards\}) in )?this digimon's digivolution cards have (?<count>#) or more colors(?: among them)?$/,
    ({ cards, count }) => {
      const value = getPrintedCount(count);
      const filter = cards?.filters[0];
      return value === undefined
        ? undefined
        : { kind: "selfDigivolutionStackDistinctColorCount", ...(filter && { filter }), op: "gte", value };
    },
  ],
  [
    new RegExp(`^there are (?<count>#) or (?:fewer|less) (?:digivolution )?cards ${under}$`),
    ({ count }) => {
      const most = getPrintedCount(count);
      return most === undefined
        ? undefined
        : { kind: "not", condition: { kind: "selfDigivolutionCountAtLeast", value: most + 1 } };
    },
  ],
  [
    new RegExp(`^${self} has an? (?<color>${colors}) digivolution card$`),
    ({ color }) => color && { kind: "selfDigivolutionStackHasColor", filter: { colors: [getColor(color.text)] } },
  ],
  [
    new RegExp(`^${self} has (?:an? )?(?<cards>\\{cards\\})(?: digivolution cards?| in ${own} digivolution cards)$`),
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && { kind: "selfDigivolutionStackMatchesFilter", filter };
    },
  ],
  [
    new RegExp(`^(?<first>\\{cards\\}) and (?<second>\\{cards\\}) are ${under}$`),
    ({ first, second }) => {
      const filters = [first, second].flatMap((cards) => cards?.filters ?? []);
      return {
        kind: "allOf",
        conditions: filters.map((filter): Condition => ({ kind: "selfDigivolutionStackMatchesFilter", filter })),
      };
    },
  ],
  [/^this card had digivolution cards$/, () => ({ kind: "selfHadDigivolutionCards" })],
];

export function readStackCondition(clause: FoldedClause): Condition | undefined {
  return readFirstMatch({ clause, forms });
}

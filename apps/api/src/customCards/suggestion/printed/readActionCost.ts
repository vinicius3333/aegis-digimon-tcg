import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { costHost } from "#api/customCards/suggestion/printed/costHost";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const forms: readonly PrintedForm<Cost>[] = [
  [/^attacking with this digimon$/, () => ({ kind: "attack" })],
  [
    /^(?:paying # (?:cost|memory)|losing # memory)$/,
    ({ all }) => {
      const memory = getPrintedCount(all);
      return memory === undefined ? undefined : { kind: "payMemory", memory };
    },
  ],
  [
    /^playing (?<cards># \{cards\}) from this digimon's digivolution cards without paying the cost$/,
    ({ cards }) =>
      getPrintedCount(cards) === 1
        ? {
            kind: "playFromDigivolutionCards",
            target: { filter: { ...cards?.filters[0], controller: "mine" }, count: 1 },
            hostTarget: selfTarget,
          }
        : undefined,
  ],
  [
    /^digivolving (?<target>this digimon|# of your \{cards\}) into (?<into># \{cards\}) from (?<source>hand or trash|trash or hand|hand|trash) with the cost reduced by (?<reduction>#)$/,
    ({ target: printed, into, source, reduction }) => {
      const target = readPrintedTarget({ clause: printed });
      const costReduction = getPrintedCount(reduction);
      return target?.count === 1 && getPrintedCount(into) === 1 && costReduction !== undefined
        ? {
            kind: "digivolve",
            target,
            into: { ...into?.filters[0], controller: "mine" },
            from: getPrintedZones(source?.text),
            costReduction,
          }
        : undefined;
    },
  ],
  [
    /^moving (?:# of )?your (?<cards>\{cards\}) from (?:the|your) breeding area to (?:the|your) battle area$/,
    ({ all, cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) && (getPrintedCount(all) ?? 1) === 1
        ? {
            kind: "moveToBattleArea",
            target: { filter: { ...filter, controller: "mine", zone: "breeding" }, count: 1, bindAs: costHost },
          }
        : undefined;
    },
  ],
  [
    /^revealing (?<cards># \{cards\}) from hand$/,
    ({ cards }) => {
      const count = getPrintedCount(cards);
      return count === undefined
        ? undefined
        : {
            kind: "reveal",
            target: { filter: { ...cards?.filters[0], controller: "mine", zone: "hand" }, count, from: ["hand"] },
          };
    },
  ],
];

export function readActionCost(clause: FoldedClause): Cost | undefined {
  return readFirstMatch({ clause, forms });
}

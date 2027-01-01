import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const played =
  /^(?<choice>you may )?play (?<cards># \{cards\}) from your opponent's (?<hosts>\{cards\})'s digivolution cards or trash without paying the cost(?<silent> without \[on play\] effects)?$/;

export function readRivalCardPlay(clause: FoldedClause): Action | undefined {
  const { choice, cards, hosts, silent } = matchFoldedClause({ clause, pattern: played }) ?? {};
  const [filter] = cards?.filters ?? [];
  const [host] = hosts?.filters ?? [];
  return filter && host && filter.kind?.join() === "Digimon" && isFieldFilter(host) && getPrintedCount(cards) === 1
    ? {
        kind: "PlayWithoutCost",
        target: {
          filter: { ...filter, controller: "opponent", hostFilter: { ...host, controller: "opponent" } },
          count: 1,
        },
        from: ["trash", "digivolutionCards"],
        payCost: false,
        ...(choice && { optional: true }),
        ...(silent && { suppressOnPlayEffects: true }),
      }
    : undefined;
}

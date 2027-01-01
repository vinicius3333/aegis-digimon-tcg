import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isPlayableFilter } from "#api/customCards/suggestion/printed/isPlayableFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Params = { clause: FoldedClause; leaving: Target | undefined };

const compared =
  /^(?<choice>you may )?play (?<cards># \{cards\}) from (?<source>hand or trash|trash or hand|hand|trash) with a play cost (?<difference>#) (?<limit>higher|lower) than that digimon(?:'s)? without paying the cost$/;

export function readLeavingPlay({ clause, leaving }: Params): Action[] | undefined {
  const printed = leaving && matchFoldedClause({ clause, pattern: compared });
  const [filter] = printed?.cards?.filters ?? [];
  const count = getPrintedCount(printed?.cards);
  const difference = getPrintedCount(printed?.difference);
  if (!filter || !isPlayableFilter(filter) || count !== 1 || difference === undefined) {
    return undefined;
  }
  const relativeToLeavingDigimon = printed?.limit?.text === "lower" ? -difference : difference;
  return [
    {
      kind: "PlayFromZone",
      target: {
        filter: { ...filter, controller: "mine", playCost: { op: "eq", relativeToLeavingDigimon } },
        count,
      },
      from: getPrintedZones(printed?.source?.text),
      payCost: false,
      ...(printed?.choice && { optional: true }),
    } as Action,
  ];
}

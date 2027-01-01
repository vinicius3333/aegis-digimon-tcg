import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { CountedMove } from "#api/customCards/suggestion/printed/CountedMove";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getVirtualBase } from "#api/customCards/suggestion/printed/getVirtualBase";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedPlacement } from "#api/customCards/suggestion/printed/readPrintedPlacement";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const placedFirst =
  /^(?<placement>you may place # [^.]{1,80}? from (?:hand|trash) under this tamer(?: in any order)?) to digivolve it into (?:an? |# )?(?<into>\{cards\}) (?:from|in the) hand(?: for (?:its|the) (?:digivolution )?cost)? as if this tamer (?:is|was|were) an? (?<base>\{cards\})$/;

export function readTamerDigivolution(clause: FoldedClause): Action[] | undefined {
  const { placement: printed, into, base } = matchFoldedClause({ clause, pattern: placedFirst }) ?? {};
  const placement = printed && readPrintedPlacement({ clause: printed });
  const count = getPrintedCount(printed);
  const [evolved] = into?.filters ?? [];
  const virtualBase = getVirtualBase(base);
  return placement && count !== undefined && evolved && virtualBase
    ? [
        placement,
        {
          kind: "Digivolve",
          target: selfTarget,
          into: { ...evolved, controllerDefault: "mine" },
          from: ["hand"],
          payCost: true,
          optional: true,
          virtualBase,
          condition: { kind: "namedCountAtLeast", count, countSource: CountedMove.PLACED.value },
        },
      ]
    : undefined;
}

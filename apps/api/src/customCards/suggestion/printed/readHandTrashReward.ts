import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const payment = "(?<free> without paying the cost| with the cost reduced by (?<reduction>#))";
const trashed = new RegExp(
  `^when(?:ever)? (?:an? )?(?<cards>\\{cards\\}) (?:is|are) trashed from hand,(?:(?<evolved>this digimon) may digivolve into (?:that card|one of them)${payment.replace("free", "evolvedFree").replace("reduction", "evolvedReduction")}?|you may play (?<count>that card|one of them|it|# of (?:them|those cards))${payment})$`,
);

export function readHandTrashReward(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: trashed });
  const [filter] = printed?.cards?.filters ?? [];
  if (!printed || !filter || !isFieldFilter(filter)) {
    return undefined;
  }
  return printed.evolved ? readDigivolution({ printed, filter }) : readPlay({ printed, filter });
}

type RewardParams = { printed: Record<string, FoldedClause | undefined>; filter: Filter };

function readDigivolution({ printed, filter }: RewardParams): Action | undefined {
  const reduceCost = getPrintedCount(printed.evolvedReduction);
  return filter.kind?.join() === "Digimon"
    ? {
        kind: "SubTrigger",
        event: "whenTrashedFromHand",
        handTrashedController: "mine",
        actions: [
          {
            kind: "Digivolve",
            target: selfTarget,
            into: { ...filter, controllerDefault: "mine" },
            from: ["trash"],
            source: "triggerTrashedFromHand",
            payCost: !printed.evolvedFree || reduceCost !== undefined,
            ...(reduceCost !== undefined && { reduceCost }),
            optional: true,
          },
        ],
      }
    : undefined;
}

function readPlay({ printed, filter }: RewardParams): Action | undefined {
  const reduceCostBy = getPrintedCount(printed.reduction);
  const count = printed.count?.text.startsWith("#") ? getPrintedCount(printed.count) : 1;
  return count === 1
    ? {
        kind: "SubTrigger",
        event: "whenHandTrashed",
        fireCondition: { kind: "triggerHandTrashedSeat", seat: "mine" },
        actions: [
          {
            kind: "PlayWithoutCost",
            target: { filter: { ...filter, controller: "mine", zone: "trash" }, count },
            from: ["trash"],
            fromTriggerHandTrash: true,
            payCost: reduceCostBy !== undefined,
            ...(reduceCostBy !== undefined && { reduceCostBy }),
            optional: true,
          },
        ],
      }
    : undefined;
}

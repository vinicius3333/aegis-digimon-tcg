import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const digivolved = new RegExp(
  `^(?<target>${printedPatterns.target}) may digivolve into (?:a )?(?<into>\\{cards\\}) from (?<source>hand or trash|trash or hand|hand|trash) (?:without paying the cost|with the cost reduced by (?<reduction>#)|for (?:a|the) (?:(?:digivolution|memory|play) )?cost of (?<fixed>#))(?<ignored>,(?:and )?ignoring (?:(?:its|their|the|all) )?digivolution requirements)?$`,
);
const joined =
  /^(?:this digimon (?:and|may dna digivolve with) (?:another of your|(?:any|#) of your) (?<other>\{cards\})(?: may dna digivolve)?|(?<pair># of your \{cards\}) may dna digivolve) into (?:a )?(?<into>\{cards\}) from hand$/;

export function readPrintedDigivolution({ clause, subject }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: digivolved });
  if (!printed) {
    return readDnaDigivolution({ clause });
  }
  const target = readPrintedTarget({ clause: printed.target, subject });
  const [into] = printed.into?.filters ?? [];
  const reduceCost = getPrintedCount(printed.reduction);
  const costOverride = getPrintedCount(printed.fixed);
  const isDigimon = !into?.kind || into.kind.join() === "Digimon";
  if (
    !target ||
    !into ||
    !isDigimon ||
    target.count === "all" ||
    (printed.reduction && !reduceCost) ||
    (printed.fixed && !costOverride)
  ) {
    return undefined;
  }
  return {
    kind: "Digivolve",
    target,
    into: { ...into, controllerDefault: "mine" },
    from: getPrintedZones(printed.source?.text),
    payCost: reduceCost !== undefined || costOverride !== undefined,
    ...(reduceCost !== undefined && { reduceCost }),
    ...(costOverride !== undefined && { costOverride }),
    ...(printed.ignored && { ignoreRequirements: true }),
    optional: true,
  };
}

function readDnaDigivolution({ clause }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: joined });
  const [into] = printed?.into?.filters ?? [];
  const [other] = printed?.other?.filters ?? [];
  const [pair] = printed?.pair?.filters ?? [];
  const partner = other ?? pair;
  if (!into || !partner || into.kind?.join() !== "Digimon" || partner.kind?.join() !== "Digimon") {
    return undefined;
  }
  if (clause.values.length > 0 && clause.values[0] !== (pair ? 2 : 1)) {
    return undefined;
  }
  return {
    kind: "DnaDigivolve",
    materials: pair
      ? { filter: { ...pair, controller: "mine" }, count: 2 }
      : [
          { filter: { isSelfRef: true }, count: 1, zone: "battleArea" },
          { filter: { ...partner, controller: "mine", excludeSelf: true }, count: 1, zone: "battleArea" },
        ],
    into: { ...into, controllerDefault: "mine", zone: "hand", hasDnaDigivolutionRequirement: true },
    payCost: true,
    optional: true,
  };
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const next =
  /^the next time (?:you would digivolve )?(?:one|#) of your (?<cards>\{cards\})(?: (?:would )?digivolves?)?(?: from level (?<level>#) to level (?<nextLevel>#))?(?: into (?:an? )?(?<into>\{cards\}))?(?<timed> this turn)?,(?:reduce|decrease) the digivolution cost by (?<amount>#)(?<lasting> for the turn)?$/;

const own =
  /^for the turn,when this digimon would digivolve(?: into (?:an? )?(?<into>\{cards\}))?,reduce the digivolution cost by (?<amount>#)$/;

export function readNextDigivolution(clause: FoldedClause): Action | undefined {
  return readTimedReduction(clause) ?? readOwnReduction(clause);
}

function readOwnReduction(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: own });
  const [into] = printed?.into?.filters ?? [];
  const [amount] = printed?.amount?.values ?? [];
  return typeof amount === "number"
    ? {
        kind: "CostModifier",
        mode: "reduce",
        costType: "digivolve",
        amount,
        target: selfTarget,
        ...(into && { into }),
        duration: "forTheTurn",
      }
    : undefined;
}

function readTimedReduction(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: next });
  const [filter] = printed?.cards?.filters ?? [];
  const [into] = printed?.into?.filters ?? [];
  const [level] = printed?.level?.values ?? [];
  const [nextLevel] = printed?.nextLevel?.values ?? [];
  const [amount] = printed?.amount?.values ?? [];
  const isTimed = printed?.timed ?? printed?.lasting;
  const isLeveled = typeof level === "number" && typeof nextLevel === "number";
  if (!printed || !isTimed || !filter || !isFieldFilter(filter) || typeof amount !== "number" || (into && isLeveled)) {
    return undefined;
  }
  const result = isLeveled ? { kind: ["Digimon" as const], levels: [nextLevel] } : into;
  return {
    kind: "CostModifier",
    mode: "reduce",
    costType: "digivolve",
    amount,
    target: { filter: { ...filter, controller: "mine", ...(isLeveled && { levels: [level] }) }, count: "all" },
    ...(result && { into: result }),
    duration: "forTheTurn",
    once: true,
  };
}

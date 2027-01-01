import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const ownStack = "(?:this digimon's|its) digivolution cards";
const eachName = new RegExp(
  `^(?<choice>you may )?play # of each (?<cards>\\{cards\\}) with different names from ${ownStack} without paying the cost$`,
);
const eachLevel = new RegExp(
  `^(?<choice>you may )?play # (?:each of|of each) (?<levels>level #(?:, ?level #)*),? ?and (?<cards>\\{cards\\}) from ${ownStack} without paying the cost$`,
);

export function readEachPlay(clause: FoldedClause): Action | undefined {
  return clause.values[0] === 1 ? (readEachName(clause) ?? readEachLevel(clause)) : undefined;
}

function readEachName(clause: FoldedClause): Action | undefined {
  const { choice, cards } = matchFoldedClause({ clause, pattern: eachName }) ?? {};
  const [filter] = cards?.filters ?? [];
  return filter && (!filter.kind || isFieldFilter(filter))
    ? {
        kind: "PlayWithoutCost",
        target: {
          filter: { ...filter, controller: "mine", hostFilter: { isSelfRef: true } },
          count: "all",
          distinctNames: true,
        },
        from: ["digivolutionCards"],
        payCost: false,
        ...(choice && { optional: true }),
      }
    : undefined;
}

function readEachLevel(clause: FoldedClause): Action | undefined {
  const { choice, levels: printed, cards } = matchFoldedClause({ clause, pattern: eachLevel }) ?? {};
  const { levels: last, ...look } = cards?.filters[0] ?? {};
  const levels = [...(printed?.values ?? []), ...(last ?? [])].filter((level) => typeof level === "number");
  if (!printed || last?.length !== 1 || look.kind?.join() !== "Digimon" || new Set(levels).size < levels.length) {
    return undefined;
  }
  const [target, ...others] = levels.map((level) => ({
    filter: { ...look, levels: [level], controller: "mine" as const },
    count: 1,
  }));
  return (
    target && {
      kind: "PlayWithoutCost",
      target,
      additionalSimultaneousTargets: others,
      fromOwnDigivolutionStack: true,
      from: ["digivolutionCards"],
      payCost: false,
      ...(choice && { optional: true }),
    }
  );
}

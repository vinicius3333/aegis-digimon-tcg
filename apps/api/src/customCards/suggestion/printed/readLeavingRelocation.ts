import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const relocation =
  /^when this digimon would leave the battle area,by playing (?<one>#) (?<cards>\{cards\}) from (?:(?<stack>this digimon's digivolution cards)(?<both> or from trash)?|trash),place this digimon as that digimon's bottom digivolution card$/;

export function readLeavingRelocation(clause: FoldedClause): ReplacementAction | undefined {
  const { one, cards, stack, both } = matchFoldedClause({ clause, pattern: relocation }) ?? {};
  const [filter] = cards?.filters ?? [];
  const isDigimon = !filter?.kind || filter.kind.join() === "Digimon";
  if (!filter || !isDigimon || one?.values[0] !== 1) {
    return undefined;
  }
  return {
    kind: "Replacement",
    event: "wouldLeavePlay",
    mode: "prevent",
    optional: true,
    target: selfTarget,
    playAndRelocateSourceUnder: {
      filter: { ...filter, kind: ["Digimon"], controller: "mine" },
      from: [...(stack ? ["digivolutionCards" as const] : []), ...(!stack || both ? ["trash" as const] : [])],
    },
  };
}

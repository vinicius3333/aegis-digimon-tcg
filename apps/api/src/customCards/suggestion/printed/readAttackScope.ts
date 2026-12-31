import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";

type AttackScope = Pick<Extract<Action, { kind: "Attack" }>, "attackTargetScope">;

const attack = new RegExp(`^attacks?(?: ${printedPatterns.attackScope})?`);

export function readAttackScope(clause: FoldedClause | undefined): AttackScope | undefined {
  const printed = clause && matchFoldedClause({ clause, pattern: attack });
  if (!printed || (printed.rival && JSON.stringify(printed.rival.filters[0]) !== '{"kind":["Digimon"]}')) {
    return undefined;
  }
  if (printed.player) {
    return { attackTargetScope: "player" };
  }
  return printed.rival ? { attackTargetScope: "digimon" } : {};
}

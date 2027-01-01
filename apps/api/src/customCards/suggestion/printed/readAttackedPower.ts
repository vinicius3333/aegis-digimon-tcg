import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const attacked =
  /^(?:this digimon (?:is attacking|attacks|attacked)|(?:you )?attack(?:ed|ing)?) (?:an opponent's|(?:one of )?your opponent's|an?) \{cards\} with (?:a )?higher dp(?: than (?:this digimon|it))?$/;

export function readAttackedPower(clause: FoldedClause): Condition | undefined {
  const isAnyDigimon = JSON.stringify(clause.filters) === '[{"kind":["Digimon"]}]';
  return isAnyDigimon && matchFoldedClause({ clause, pattern: attacked })
    ? { kind: "lastTargetDpGreaterThanSelf" }
    : undefined;
}

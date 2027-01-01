import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const reward =
  /^(?:if|when) this digimon (?:dna digivolves|would dna digivolve) into (?:an? )?(?<into>\{cards\}),gain (?<amount>#) memory$/;

export function readDnaReward(clause: FoldedClause): Action[] | undefined {
  const { into, amount: printed } = matchFoldedClause({ clause, pattern: reward }) ?? {};
  const [filter] = into?.filters ?? [];
  const [amount] = printed?.values ?? [];
  return filter && typeof amount === "number"
    ? [
        {
          kind: "Replacement",
          event: "wouldDigivolve",
          mode: "gainMemoryOnDna",
          amount,
          sourceFilter: { isSelfRef: true },
          into: filter,
        },
      ]
    : undefined;
}

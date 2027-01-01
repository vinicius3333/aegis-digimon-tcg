import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const memoryPromptsMax = 8;
const charge = /^this digimon gets \+(?<amount>#) dp for the turn for each of up to (?<most>#) memory you may pay$/;

export function readPaidMemoryCharge(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: charge });
  const [maxMemory] = printed?.most?.values ?? [];
  const [amount] = printed?.amount?.values ?? [];
  return typeof maxMemory === "number" && typeof amount === "number" && maxMemory > 0 && maxMemory <= memoryPromptsMax
    ? [{ kind: "PayMemoryUpTo", maxMemory, target: selfTarget, amount, duration: "forTheTurn", optional: true }]
    : undefined;
}

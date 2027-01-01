import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const power = /^(?:add the trashed card's dp to this digimon|this digimon gains the trashed card's dp) for the turn$/;
const colors =
  /^(?:treat this digimon as also having|this digimon is also treated as having) the colors of the trashed card for the turn$/;

export function readTrashedCardCharge({ text, values, filters }: FoldedClause): Action[] | undefined {
  if (values.length > 0 || filters.length > 0) {
    return undefined;
  }
  if (power.test(text)) {
    return [
      { kind: "AddDPFromTrashedCard", target: selfTarget, duration: "forTheTurn", from: "trashedRedDigimon" } as Action,
    ];
  }
  return colors.test(text)
    ? [{ kind: "GrantStatic", target: selfTarget, grant: "colorFromLastTrashed", duration: "forTheTurn" } as Action]
    : undefined;
}

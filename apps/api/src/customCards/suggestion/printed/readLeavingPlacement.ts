import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const placement =
  /^(?<choice>you may )?place (?:those digimon|them) (?<face>face[- ]up )?(?:at|on) the (?<end>top|bottom) of your security stack$/;

export function readLeavingPlacement(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: placement });
  return (
    printed && {
      kind: "SecurityManipulation",
      op: "placeAsSecurity",
      controller: "mine",
      source: { filter: { useTriggerSource: true }, count: "all" },
      toTop: printed.end?.text === "top",
      ...(printed.face && { faceUp: true }),
      ...(printed.choice && { optional: true }),
    }
  );
}

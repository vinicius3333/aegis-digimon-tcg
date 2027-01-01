import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";

export function readBattleEndDigivolution(clause: ClauseTemplate): Action | undefined {
  const action = readPrintedDigivolution({ clause: foldClause(clause), cardPlace: CardPlace.TRASH.value });
  return action?.kind === "Digivolve" && JSON.stringify(action.into) === '{"isSelfRef":true}'
    ? { ...action, from: ["security", "trash"], source: "triggerSource" }
    : undefined;
}

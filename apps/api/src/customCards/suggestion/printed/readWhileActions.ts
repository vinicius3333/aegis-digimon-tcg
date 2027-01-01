import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { gateLastingAction } from "#api/customCards/suggestion/printed/gateLastingAction";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readAttackRule } from "#api/customCards/suggestion/printed/readAttackRule";
import { readDeletionLimit } from "#api/customCards/suggestion/printed/readDeletionLimit";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { readSeatWideChange } from "#api/customCards/suggestion/printed/readSeatWideChange";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const lasting = /^while (?<printed>.+?),(?<change>(?:this |it |all |your |add ).+)$/;

export function readWhileActions(clause: FoldedClause): Action[] | undefined {
  const { printed, change } = matchFoldedClause({ clause, pattern: lasting }) ?? {};
  const condition = printed && readPrintedCondition(printed);
  if (!condition || !change) {
    return undefined;
  }
  const subject = printed.text.includes("this digimon") ? selfTarget : undefined;
  const held = { clause: change, subject, isContinuous: true };
  const rule = readAttackRule(held) ?? readDeletionLimit(change) ?? readSeatWideChange(held);
  const gated = (rule ? [rule] : readGrantedChanges(held))?.map((action) => gateLastingAction({ action, condition }));
  return gated?.every((actions) => actions !== undefined) ? gated.flat() : undefined;
}

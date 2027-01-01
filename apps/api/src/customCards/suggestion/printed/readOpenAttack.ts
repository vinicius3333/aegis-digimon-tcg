import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedAttack } from "#api/customCards/suggestion/printed/readPrintedAttack";

const open = /^(?<attack>.+ attacks? .+) regardless of orientation$/;

export function readOpenAttack({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const { attack } = matchFoldedClause({ clause, pattern: open }) ?? {};
  const action = attack && readPrintedAttack({ clause: attack, subject });
  return action?.kind === "Attack" && action.attackTargetScope === "digimon"
    ? [{ ...action, canAttackUnsuspended: true }]
    : undefined;
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readArrangedBattle } from "#api/customCards/suggestion/printed/readArrangedBattle";
import { readBudgetDeletion } from "#api/customCards/suggestion/printed/readBudgetDeletion";
import { readChosenDeletion } from "#api/customCards/suggestion/printed/readChosenDeletion";
import { readHostedPlay } from "#api/customCards/suggestion/printed/readHostedPlay";
import { readLeavingPlay } from "#api/customCards/suggestion/printed/readLeavingPlay";
import { readLimitedDigivolution } from "#api/customCards/suggestion/printed/readLimitedDigivolution";
import { readMixedPlacement } from "#api/customCards/suggestion/printed/readMixedPlacement";
import { readNextPaidDigivolution } from "#api/customCards/suggestion/printed/readNextPaidDigivolution";
import { readOpenAttack } from "#api/customCards/suggestion/printed/readOpenAttack";
import { readPaidMemoryCharge } from "#api/customCards/suggestion/printed/readPaidMemoryCharge";
import { readPinnedDnaDigivolution } from "#api/customCards/suggestion/printed/readPinnedDnaDigivolution";
import { readRelatedDigivolution } from "#api/customCards/suggestion/printed/readRelatedDigivolution";
import { readSameColorPlay } from "#api/customCards/suggestion/printed/readSameColorPlay";
import { readSuspendLock } from "#api/customCards/suggestion/printed/readSuspendLock";
import { readTrashedCardCharge } from "#api/customCards/suggestion/printed/readTrashedCardCharge";
import { readVirtualDigivolution } from "#api/customCards/suggestion/printed/readVirtualDigivolution";

type Params = PrintedPartParams & { leaving?: Target };

export function readLastWordings({ leaving, ...params }: Params): Action[] | undefined {
  return (
    readPaidMemoryCharge(params.clause) ??
    readArrangedBattle(params.clause) ??
    readBudgetDeletion(params.clause) ??
    readLeavingPlay({ clause: params.clause, leaving }) ??
    readChosenDeletion(params) ??
    readOpenAttack(params) ??
    readHostedPlay(params.clause) ??
    readMixedPlacement(params.clause) ??
    readLimitedDigivolution(params) ??
    readSuspendLock(params) ??
    readSameColorPlay(params) ??
    readTrashedCardCharge(params.clause) ??
    readPinnedDnaDigivolution({ clause: params.clause, subject: leaving ?? params.subject }) ??
    readVirtualDigivolution(params) ??
    readRelatedDigivolution(params) ??
    readNextPaidDigivolution(params)
  );
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const turnEnd = "at (?:turn end|the end of (?:the|this) turn)";
const deleted = new RegExp(`^(?:${turnEnd},delete this digimon|delete this digimon ${turnEnd})$`);

export function readLaterSelfDeletion({ clause, cardPlace }: PrintedPartParams): Action | undefined {
  return deleted.test(clause.text) && !cardPlace ? { kind: "Delete", target: selfTarget, at: "endOfTurn" } : undefined;
}

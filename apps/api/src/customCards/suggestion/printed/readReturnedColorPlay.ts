import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";

const sameColor = /(?<=^(?:you may )?play # \{cards\}) with the same colors? as the returned card(?= from )/;

export function readReturnedColorPlay({ clause, subject }: PrintedPartParams): Action | undefined {
  const text = clause.text.replace(sameColor, "");
  const play = text === clause.text ? undefined : readPrintedPlay({ clause: { ...clause, text }, subject });
  return play?.kind === "PlayWithoutCost"
    ? { ...play, target: { ...play.target, filter: { ...play.target.filter, sameColorAsReturned: true } } }
    : undefined;
}

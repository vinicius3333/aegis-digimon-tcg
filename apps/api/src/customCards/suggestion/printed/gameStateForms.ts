import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

export const gameStateForms: readonly PrintedForm<Action>[] = [
  [/^(?:you win|your opponent loses) the game$/, () => ({ kind: "WinGame", winner: "controller" })],
  [
    /^set (?:your opponent's memory to #|(?:the )?memory to # on your opponent's side)$/,
    ({ all }) => {
      const value = getPrintedCount(all);
      return value === undefined ? undefined : { kind: "SetMemory", value, controller: "opponent" };
    },
  ],
];

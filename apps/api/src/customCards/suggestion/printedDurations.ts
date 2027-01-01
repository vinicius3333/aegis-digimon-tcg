import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";

export const printedDurations: Readonly<Record<string, EffectDurationRef>> = {
  "until your opponent's turn ends": "untilOpponentTurnEnd",
  "until your turn ends": "untilYourTurnEnd",
  "for the turn": "forTheTurn",
  "for this attack": "forTheAttack",
};

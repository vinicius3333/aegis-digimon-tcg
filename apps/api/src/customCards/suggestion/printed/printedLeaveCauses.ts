import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";

export const printedLeaveCauses: Readonly<Record<string, ReplacementAction["leaveCause"]>> = {
  "by your opponent's effects": "byOpponentEffect",
  "by an opponent's effect": "byOpponentEffect",
  "other than by your effects": "otherThanYourEffect",
  "other than by one of your effects": "otherThanYourEffect",
  "other than in battle": "otherThanBattle",
  "in battle": "byBattle",
  "by effects": "byEffect",
  "by an effect": "byEffect",
};

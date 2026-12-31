import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";

export const printedLeaveCauses: Readonly<Record<string, Pick<ReplacementAction, "exceptDigiXros" | "leaveCause">>> = {
  "by your opponent's effects": { leaveCause: "byOpponentEffect" },
  "by an opponent's effect": { leaveCause: "byOpponentEffect" },
  "other than by your effects": { leaveCause: "otherThanYourEffect" },
  "other than by one of your effects": { leaveCause: "otherThanYourEffect" },
  "other than in battle": { leaveCause: "otherThanBattle" },
  "other than by battle": { leaveCause: "otherThanBattle" },
  "outside of battle": { leaveCause: "otherThanBattle" },
  "outside of a battle": { leaveCause: "otherThanBattle" },
  "other than by digixros": { exceptDigiXros: true },
  "in battle": { leaveCause: "byBattle" },
  "by battle": { leaveCause: "byBattle" },
  "by effects": { leaveCause: "byEffect" },
  "by an effect": { leaveCause: "byEffect" },
};

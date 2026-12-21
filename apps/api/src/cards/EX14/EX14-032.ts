import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const suspendThenBoost: Action[] = [
  {
    kind: "Suspend",
    effectTextPart: "You may suspend 1 Digimon.",
    target: { filter: { controllerDefault: "any", kind: ["Digimon"] }, count: 1 },
    optional: true,
  },
  {
    kind: "ModifyDP",
    effectTextPart: "Then, 1 of your Digimon gets +3000 DP until your opponent's turn ends.",
    target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
    amount: 3000,
    duration: "untilOpponentTurnEnd",
  },
];

export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Vortex" }] },
    { trigger: "OnPlay", actions: suspendThenBoost },
    { trigger: "WhenDigivolving", actions: suspendThenBoost },
    { trigger: "Static", isInherited: true, actions: [], keywords: [{ keyword: "Alliance" }] },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 4, names: ["Garurumon"], cost: 3, isAlternate: true }],
};

registerIrCard("EX14-032", compiled);

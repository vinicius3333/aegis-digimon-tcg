import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";
import { lustLeaveGuard } from "#api/cards/EX14/lustLeaveGuard";

const suspendThenLock: Action[] = [
  {
    kind: "Suspend",
    effectTextPart: "Suspend 1 of your opponent's Digimon.",
    target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
  },
  {
    kind: "Restrict",
    target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
    restriction: "unsuspendDuringOwnUnsuspendPhase",
    duration: "untilOpponentNextUnsuspendPhase",
    cost: {
      kind: "trash",
      target: { filter: { zone: "hand", controller: "mine" }, count: 1 },
      raw: "by trashing 1 card in your hand",
    },
    optional: true,
    raw: "1 of their Digimon can't unsuspend in their next unsuspend phase",
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Retaliation" }] },
    { trigger: "OnPlay", actions: suspendThenLock },
    { trigger: "OnDeletion", actions: suspendThenLock },
    lustLeaveGuard,
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 3, traits: ["Mammal", "Lust"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-044", compiled);

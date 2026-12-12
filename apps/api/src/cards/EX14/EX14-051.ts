import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CardEffect, CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { registerIrCard } from "#api/engine/effects/interpreter";

const trashHandCardCost: Cost = {
  kind: "trash",
  optional: true,
  target: { filter: { zone: "hand", controller: "mine" }, count: 1 },
  raw: "By trashing 1 card in your hand",
};

const didNotDelete = { kind: "ifThisEffectDidNotDelete", raw: "this effect didn't delete" } as const;

const opponentDeletesOrLosesSecurity: Action[] = [
  {
    kind: "Delete",
    effectTextPart: "your opponent may delete 1 of their Digimon or Tamers.",
    target: { chooser: "opponent", filter: { controller: "opponent", kind: ["Digimon", "Tamer"] }, count: 1 },
    optional: true,
    controller: "opponent",
    allowCostWithoutTarget: true,
  },
  {
    kind: "Trash",
    effectTextPart: "If this effect didn't delete, trash their top security card",
    target: { filter: { controller: "opponent", zone: "security", position: "top" }, count: 1 },
    condition: didNotDelete,
  },
  {
    kind: "SecurityManipulation",
    effectTextPart: "and ＜Recovery +1 (Deck)＞.",
    op: "addTop",
    controller: "mine",
    source: "deck",
    amount: 1,
    condition: didNotDelete,
  },
];

function buildTrashHandEffect(trigger: "OnPlay" | "WhenDigivolving" | "WhenAttacking"): CardEffect {
  return { trigger, cost: trashHandCardCost, actions: opponentDeletesOrLosesSecurity };
}

export const compiled: CompiledCard = {
  effects: [
    buildTrashHandEffect("OnPlay"),
    buildTrashHandEffect("WhenDigivolving"),
    buildTrashHandEffect("WhenAttacking"),
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenSecurityRemoved",
          sourceFilter: { controller: "any" },
          actions: [
            {
              kind: "Delete",
              effectTextPart: "you may delete 1 of your opponent's lowest level Digimon.",
              target: { filter: { controller: "opponent", kind: ["Digimon"], superlative: "lowestLevel" }, count: 1 },
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      isInherited: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "whenSecurityRemoved",
          sourceFilter: { controller: "opponent" },
          actions: [
            {
              kind: "Delete",
              effectTextPart: "delete 1 of their Digimon with the lowest level.",
              target: { filter: { controller: "opponent", kind: ["Digimon"], superlative: "lowestLevel" }, count: 1 },
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  assemblyRequirement: [
    { reduceCost: 5, materials: [{ count: 1, kinds: ["Digimon"], names: ["Lucemon"], dpMax: 10000 }] },
  ],
  digivolutionRequirement: [{ namesExact: ["Lucemon"], cost: 5, isAlternate: true }],
};

registerIrCard("EX14-051", compiled);

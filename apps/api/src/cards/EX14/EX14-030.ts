import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const suspendAndLock: Action[] = [
  {
    kind: "Suspend",
    effectTextPart: "Suspend 1 of your opponent's Digimon or Tamers.",
    target: { filter: { controller: "opponent", kind: ["Digimon", "Tamer"] }, count: 1 },
  },
  {
    kind: "Restrict",
    effectTextPart:
      "Then, by trashing 1 card in your hand, 1 of their Digimon or Tamers can't unsuspend until their turn ends.",
    target: { filter: { controller: "opponent", kind: ["Digimon", "Tamer"] }, count: 1 },
    restriction: "unsuspend",
    duration: "untilOpponentTurnEnd",
    cost: {
      kind: "trash",
      target: { filter: { controller: "mine", zone: "hand" }, count: 1 },
      raw: "by trashing 1 card in your hand",
    },
    optional: true,
    abortOnDecline: true,
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Fortitude" }] },
    { trigger: "OnPlay", actions: suspendAndLock },
    { trigger: "WhenDigivolving", actions: suspendAndLock },
    {
      trigger: "OpponentsTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenHandTrashed",
          actions: [
            {
              kind: "Digivolve",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              into: {
                controllerDefault: "mine",
                kind: ["Digimon"],
                nameOrTrait: [{ tokens: ["Belphemon"], match: "name" }],
              },
              from: ["trash"],
              payCost: false,
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "OpponentsTurn",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenHandTrashed",
          actions: [
            {
              kind: "PlayWithoutCost",
              target: {
                filter: {
                  controller: "mine",
                  zone: "trash",
                  kind: ["Digimon"],
                  colors: ["Purple"],
                  levelComparison: { op: "lte", value: 4 },
                },
                count: 1,
              },
              from: ["trash"],
              payCost: false,
              optional: true,
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Porcupamon"], cost: 3, isAlternate: true }],
};

registerIrCard("EX14-030", compiled);

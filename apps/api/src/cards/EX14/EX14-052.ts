import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const sharedUseKey = "lady-devimon-trash-play";
const playFromTrash: Action[] = [
  {
    kind: "PlayWithoutCost",
    target: {
      filter: {
        controller: "mine",
        playCostLte: 4,
        nameOrTrait: [{ tokens: ["Mammal", "Lust"], match: "trait" }],
      },
      count: 1,
    },
    from: ["trash"],
    payCost: false,
    cost: {
      kind: "trash",
      target: { filter: { zone: "hand", controller: "mine" }, count: 1 },
      raw: "By trashing 1 card in your hand",
    },
    optional: true,
    abortOnDecline: true,
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenDigivolving", frequency: "OncePerTurn", sharedUseKey, actions: playFromTrash },
    { trigger: "WhenAttacking", frequency: "OncePerTurn", sharedUseKey, actions: playFromTrash },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenPlayed",
          sourceFilter: { controller: "mine", kind: ["Digimon", "Tamer"] },
          actions: [
            {
              kind: "Delete",
              effectTextPart: "you may delete 1 of your opponent's level 4 or lower Digimon.",
              target: {
                filter: { controller: "opponent", kind: ["Digimon"], levelComparison: { op: "lte", value: 4 } },
                count: 1,
              },
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "OpponentsTurn",
      frequency: "OncePerTurn",
      isInherited: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "onDeletionOf",
          sourceFilter: { controllerDefault: "any", excludeSelf: true, kind: ["Digimon"] },
          actions: [
            {
              kind: "PlayWithoutCost",
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  levelComparison: { op: "lte", value: 4 },
                  nameOrTrait: [
                    { tokens: ["Lilithmon"], match: "text" },
                    { tokens: ["Lust"], match: "trait" },
                  ],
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
};

registerIrCard("EX14-052", compiled);

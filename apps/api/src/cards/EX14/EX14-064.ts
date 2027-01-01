import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "YourTurn",
      actions: [
        {
          kind: "Replacement",
          event: "wouldDigivolve",
          sourceFilter: { isSelfRef: true, zone: "battleArea" },
          into: { controllerDefault: "mine", kind: ["Digimon"], nameOrTrait: [{ tokens: ["Gemmon"], match: "text" }] },
          actions: [
            {
              kind: "Replacement",
              event: "wouldDigivolve",
              mode: "reduceCost",
              amount: 1,
              raw: "reduce the cost by 1",
            },
          ],
          raw: "When this Digimon would digivolve into a Digimon card with [Gemmon] in its text, reduce the cost by 1",
        },
      ],
    },
    {
      trigger: "OnDeletion",
      isInherited: true,
      actions: [
        {
          kind: "PlayWithoutCost",
          target: {
            filter: { controller: "mine", nameOrTrait: [{ tokens: ["Gemmon", "Futre"], match: "nameExact" }] },
            count: 1,
          },
          from: ["hand"],
          payCost: false,
          optional: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Tokomon"], cost: 0, isAlternate: true }],
};

registerIrCard("EX14-064", compiled);

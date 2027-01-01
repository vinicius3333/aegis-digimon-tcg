import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { registerIrCard } from "#api/engine/effects/interpreter";

const self: Target = { filter: { isSelfRef: true }, count: 1, isSelf: true };

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "StartOfYourMainPhase",
      actions: [
        {
          kind: "CostGatedBlock",
          cost: {
            kind: "return",
            to: "deckBottom",
            target: self,
            raw: "By returning this Tamer to the bottom of the deck",
          },
          optional: true,
          abortOnDecline: true,
          actions: [
            {
              kind: "PlayWithoutCost",
              effectTextPart:
                "By returning this Tamer to the bottom of the deck, you may play 1 [Kanata Hondo] from your hand without paying the cost.",
              target: {
                filter: { controller: "mine", nameOrTrait: [{ tokens: ["Kanata Hondo"], match: "nameExact" }] },
                count: 1,
              },
              from: ["hand"],
              payCost: false,
              optional: true,
            },
            {
              kind: "PlayWithoutCost",
              effectTextPart:
                "After, if you don't have a Digimon, you may play 1 [Gemmon] from your trash without paying the cost.",
              target: {
                filter: { controller: "mine", nameOrTrait: [{ tokens: ["Gemmon"], match: "nameExact" }] },
                count: 1,
              },
              from: ["trash"],
              payCost: false,
              condition: {
                kind: "youHaveNone",
                filter: { controllerDefault: "mine", kind: ["Digimon"], zone: "battleArea" },
                raw: "you don't have a Digimon",
              },
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "RevealAdd",
          revealCount: 3,
          add: [
            {
              filter: { controllerDefault: "mine", nameOrTrait: [{ tokens: ["ALYSION"], match: "trait" }] },
              count: 1,
              to: "hand",
            },
          ],
          rest: "deckBottom",
        },
      ],
    },
    {
      trigger: "Security",
      isSecurity: true,
      actions: [{ kind: "PlayWithoutCost", target: self, payCost: false }],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-074", compiled);

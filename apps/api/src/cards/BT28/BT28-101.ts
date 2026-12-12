import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "OpponentsTurn",
      isSecurity: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "whenOpponentAttacks",
          actions: [
            {
              kind: "RedirectAttack",
              effectTextPart:
                "When one of your opponent's Digimon attacks, by flipping this card face down, you may change the attack target to 1 of your Digimon with [Ogudomon] in its name or the [Seven Great Demon Lords] trait.",
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  nameOrTrait: [
                    { tokens: ["Ogudomon"], match: "name" },
                    { tokens: ["Seven Great Demon Lords"], match: "trait" },
                  ],
                },
                count: 1,
              },
              cost: { kind: "flipSelfSecurity", raw: "by flipping this card face down" },
              optional: true,
              abortOnDecline: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          effectTextPart: "[Main] Add your bottom security card to the hand",
          kind: "SecurityManipulation",
          op: "toHand",
          controller: "mine",
          amount: 1,
          toTop: false,
        },
        {
          effectTextPart: "and place this card face up as the bottom security card.",
          kind: "SecurityManipulation",
          op: "placeAsSecurity",
          controller: "mine",
          toTop: false,
          faceUp: true,
        },
      ],
    },
    {
      trigger: "Security",
      isSecurity: true,
      actions: [
        {
          kind: "SelectBind",
          effectTextPart: "[Security] By suspending 1 of your [Gate of Deadly Sins] on the field,",
          target: {
            filter: {
              controller: "mine",
              zone: ["battleArea", "breeding"],
              suspended: false,
              nameOrTrait: [{ tokens: ["Gate of Deadly Sins"], match: "nameExact" }],
            },
            count: 1,
            bindAs: "gate",
          },
        },
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "you may play 1 level 6 or lower Digimon card with the [Seven Great Demon Lords] trait from under that card without paying the cost.",
          target: {
            filter: {
              controller: "mine",
              zone: "digivolutionCards",
              kind: ["Digimon"],
              levelComparison: { op: "lte", value: 6 },
              nameOrTrait: [{ tokens: ["Seven Great Demon Lords"], match: "trait" }],
              hostFilter: { boundRef: "gate" },
            },
            count: 1,
          },
          from: ["digivolutionCards"],
          payCost: false,
          cost: {
            kind: "suspend",
            target: { filter: {}, count: 1, fromSelectionRef: "gate" },
            raw: "By suspending 1 of your [Gate of Deadly Sins] on the field",
          },
          optional: true,
          abortOnDecline: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("BT28-101", compiled);

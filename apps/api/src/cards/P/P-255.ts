import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const omnimon = [{ tokens: ["Omnimon"], match: "nameExact" as const }];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Main",
      actions: [
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "[Main] You may play 1 play cost 6 or lower card with [Omnimon] or [Royal Knight] in its text from your hand without paying the cost.",
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon", "Tamer"],
              playCostLte: 6,
              nameOrTrait: [{ tokens: ["Omnimon", "Royal Knight"], match: "text" }],
            },
            count: 1,
            upTo: true,
          },
          from: ["hand"],
          payCost: false,
          optional: true,
        },
        { kind: "PlaceInBattleAreaSelf", effectTextPart: "Then, place this card in the battle area." },
      ],
    },
    {
      trigger: "OpponentsTurn",
      keywords: [{ keyword: "Delay", raw: "＜Delay＞" }],
      actions: [
        {
          kind: "SubTrigger",
          event: "whenLeavesPlay",
          leaveCause: "otherThanYourEffect",
          sourceFilter: {
            controller: "mine",
            kind: ["Digimon"],
            nameOrTrait: [{ tokens: ["Royal Knight"], match: "trait" }],
          },
          actions: [
            {
              kind: "PlayWithoutCost",
              effectTextPart:
                "You may play 1 [Omnimon] from your hand or under any of your [King Drasil_7D6] on the field without paying the cost.",
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  nameOrTrait: omnimon,
                  or: [
                    { zone: "hand" },
                    {
                      zone: "digivolutionCards",
                      hostFilter: {
                        controller: "mine",
                        nameOrTrait: [{ tokens: ["King Drasil_7D6"], match: "nameExact" }],
                        zone: ["battleArea", "breeding"],
                      },
                    },
                  ],
                },
                count: 1,
                upTo: true,
              },
              from: ["hand", "digivolutionCards"],
              payCost: false,
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "Security",
      isSecurity: true,
      actions: [
        {
          kind: "Restrict",
          effectTextPart: "[Security] 1 of your opponent's Digimon can't attack for the turn.",
          target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
          restriction: "attack",
          duration: "forTheTurn",
        },
        {
          kind: "Modal",
          effectTextPart: "Then, add this card or 1 [Omnimon] from your trash to the hand.",
          choose: 1,
          labels: ["Add this card to the hand", "Add 1 [Omnimon] from your trash to the hand"],
          options: [
            [{ kind: "AddToHandSelf" }],
            [
              {
                kind: "Return",
                target: { filter: { controller: "mine", zone: "trash", nameOrTrait: omnimon }, count: 1 },
                to: "hand",
              },
            ],
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("P-255", compiled);

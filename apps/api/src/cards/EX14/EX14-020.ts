import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { registerIrCard } from "#api/engine/effects/interpreter";

const lucemonText: Filter["nameOrTrait"] = [{ tokens: ["Lucemon"], match: "text" }];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Main",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "PlayWithoutCost",
          target: {
            filter: { controller: "mine", kind: ["Digimon", "Tamer"], nameOrTrait: lucemonText },
            count: 1,
          },
          from: ["hand", "trash"],
          payCost: true,
          reduceCostBy: 2,
          optional: true,
        },
      ],
    },
    {
      trigger: "EndOfYourTurn",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "CostGatedBlock",
          optional: true,
          abortOnDecline: true,
          cost: {
            kind: "place",
            target: { filter: { controller: "mine", kind: ["Digimon"], levels: [6] }, count: 1 },
            destination: "security",
            position: "top",
            targetIsPermanent: true,
            raw: "By placing 1 of your level 6 Digimon as the top security card",
          },
          actions: [
            {
              kind: "Digivolve",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              into: { nameOrTrait: [{ tokens: ["Lucemon: Chaos Mode"], match: "nameExact" }] },
              payCost: false,
              from: ["trash"],
              optional: true,
              allowNoTarget: true,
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
          kind: "Replacement",
          event: "wouldLeavePlay",
          mode: "prevent",
          leaveCause: "otherThanYourEffect",
          sourceFilter: { isSelfRef: true, nameOrTrait: lucemonText },
          actions: [],
          cost: {
            kind: "trash",
            target: { filter: { controller: "mine", zone: "security", position: "bottom" }, count: 1 },
            raw: "by trashing your bottom security card",
          },
          raw: "When this Digimon with [Lucemon] in its text would leave the battle area other than by your effects, by trashing your bottom security card, it doesn't leave",
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 2, texts: ["Lucemon"], cost: 5, isAlternate: true }],
};

registerIrCard("EX14-020", compiled);

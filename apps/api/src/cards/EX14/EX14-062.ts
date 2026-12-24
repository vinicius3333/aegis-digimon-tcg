import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PlayWithoutCostAction } from "@aegis/shared/effects/ir/actions/play";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const playLucemon: PlayWithoutCostAction = {
  kind: "PlayWithoutCost",
  target: {
    filter: {
      controller: "mine",
      kind: ["Digimon"],
      playCostLte: 10,
      nameOrTrait: [{ tokens: ["Lucemon"], match: "name" }],
      hostFilter: { isSelfRef: true },
    },
    count: 1,
  },
  from: ["trash", "digivolutionCards"],
  payCost: false,
  bindResultAs: "playedLucemon",
};

const playLucemonThenDelete: Action[] = [
  {
    kind: "Modal",
    choose: 1,
    optional: true,
    labels: ["Battle area", "Breeding area"],
    optionConditions: [null, { kind: "youHaveNone", filter: { controller: "mine", zone: "breeding" } }],
    options: [[playLucemon], [{ ...playLucemon, breeding: true }]],
  },
  {
    kind: "Delete",
    target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
    condition: { kind: "bindingExists", ref: "playedLucemon" },
    optional: true,
  },
];

export const compiled: CompiledCard = {
  effects: [
    { trigger: "OnPlay", actions: playLucemonThenDelete },
    { trigger: "WhenDigivolving", actions: playLucemonThenDelete },
    {
      trigger: "EndOfAllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "Trash",
          effectTextPart: "Your opponent trashes 2 cards in their hand or security stack.",
          chooser: "opponent",
          target: { filter: { controller: "opponent", zone: ["hand", "security"] }, count: 2 },
          trackSecurityCount: "trashedSecurity",
        },
        {
          kind: "Delete",
          effectTextPart:
            "Then, delete 2 of their Digimon. For each security card this effect trashed, reduce the number of Digimon deleted by 1.",
          target: {
            filter: { controller: "opponent", kind: ["Digimon"] },
            count: 2,
            countModifier: {
              amount: -1,
              scaling: { per: 1, unit: "namedCount", countSource: "trashedSecurity" },
            },
          },
        },
      ],
    },
  ],
  digivolutionRequirement: [{ namesExact: ["Lucemon: Chaos Mode", "Lucemon: Larva"], cost: 6, isAlternate: true }],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-062", compiled);

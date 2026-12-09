import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const trashAndDeDigivolve: Action[] = [
  {
    kind: "TrashTopDeck",
    effectTextPart: "Trash the top 3 cards of your deck",
    controller: "mine",
    amount: 3,
  },
  {
    kind: "DeDigivolve",
    effectTextPart: "and ＜De-Digivolve 1＞ all of your opponent's Digimon.",
    target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: "all" },
    amount: 1,
  },
  {
    kind: "Restrict",
    effectTextPart: "Then, if your trash has 10 or more cards, this Digimon's attack target can't change for the turn.",
    target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
    restriction: "attackTargetChange",
    duration: "forTheTurn",
    condition: {
      kind: "zoneCount",
      seat: "mine",
      zone: "trash",
      op: "gte",
      value: 10,
      raw: "your trash has 10 or more cards",
    },
  },
];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [
        { keyword: "SecurityAttack", amount: 1, raw: "＜Security A. +1＞" },
        { keyword: "Execute", raw: "＜Execute＞" },
        { keyword: "Decode", raw: "＜Decode (Lv.3 w/[Impmon] in name)＞" },
      ],
    },
    {
      trigger: "AllTurns",
      actions: [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          leaveCause: "otherThanBattle",
          sourceFilter: { isSelfRef: true },
          actions: [
            {
              kind: "PlayWithoutCost",
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  hostFilter: { isSelfRef: true },
                  levelComparison: { op: "eq", value: 3 },
                  nameOrTrait: [{ tokens: ["Impmon"], match: "name" }],
                },
                count: 1,
              },
              from: ["digivolutionCards"],
              payCost: false,
              playedByDecode: true,
              optional: true,
            },
          ],
        },
      ],
    },
    { trigger: "OnPlay", frequency: "OncePerTurn", sharedUseKey: "trash-de-digivolve", actions: trashAndDeDigivolve },
    {
      trigger: "WhenDigivolving",
      frequency: "OncePerTurn",
      sharedUseKey: "trash-de-digivolve",
      actions: trashAndDeDigivolve,
    },
    {
      trigger: "WhenAttacking",
      frequency: "OncePerTurn",
      sharedUseKey: "trash-de-digivolve",
      actions: trashAndDeDigivolve,
    },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          effectTextPart:
            "When your deck is trashed from, you may delete up to 2 of your opponent's level 4 or lower Digimon. For every 10 cards in your trash, add 1 to the level maximum.",
          event: "onDiscardLibrary",
          sourceFilter: { controller: "mine" },
          optional: true,
          actions: [
            {
              kind: "Delete",
              effectTextPart:
                "you may delete up to 2 of your opponent's level 4 or lower Digimon. For every 10 cards in your trash, add 1 to the level maximum.",
              target: {
                filter: {
                  controller: "opponent",
                  kind: ["Digimon"],
                  levelComparison: { op: "lte", value: 4 },
                },
                count: 2,
                upTo: true,
              },
              scaling: { per: 10, filter: { controller: "mine" }, unit: "trash", levelCeilingAdd: 1 },
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [
    { level: 5, traits: ["Wizard", "Gluttony"], cost: 3, isAlternate: true },
    { level: 3, names: ["Impmon"], cost: 4, controllerTrashCountMin: 10, isAlternate: true },
  ],
};

registerIrCard("EX14-055", compiled);

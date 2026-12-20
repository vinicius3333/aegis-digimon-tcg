import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CardEffect, CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const playLustCard: Action[] = [
  {
    kind: "PlayWithoutCost",
    target: {
      filter: {
        controller: "mine",
        playCostLte: 5,
        nameOrTrait: [{ tokens: ["Mammal", "Wizard", "Dark Animal", "Lust"], match: "trait" }],
      },
      count: 1,
    },
    from: ["hand", "trash"],
    payCost: false,
    showsHandAndTrash: true,
    optional: true,
  },
];
const playEffect = (trigger: "OnPlay" | "WhenDigivolving" | "WhenAttacking" | "Counter"): CardEffect => ({
  trigger,
  frequency: "OncePerTurn",
  sharedUseKey: "lilithmon-play-lust-card",
  actions: playLustCard,
});
const twoDigimonBattle: Action[] = [
  {
    kind: "SelectBind",
    target: { filter: { controllerDefault: "any", kind: ["Digimon"] }, count: 2, bindAs: "lilithmonBattlers" },
    optional: true,
    abortOnDecline: true,
    raw: "you may have 2 Digimon battle",
  },
  {
    kind: "Battle",
    attacker: {
      filter: { controllerDefault: "any", kind: ["Digimon"] },
      count: 1,
      fromSelectionRef: "lilithmonBattlers",
    },
    defender: {
      filter: { controllerDefault: "any", kind: ["Digimon"] },
      count: 1,
      fromSelectionRef: "lilithmonBattlers",
    },
    raw: "have 2 Digimon battle",
  },
];
export const compiled: CompiledCard = {
  effects: [
    playEffect("OnPlay"),
    playEffect("WhenDigivolving"),
    playEffect("WhenAttacking"),
    playEffect("Counter"),
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenPlayed",
          sourceFilter: { controllerDefault: "any", kind: ["Digimon", "Tamer"], byEffect: true },
          actions: twoDigimonBattle,
        },
      ],
    },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "onDeletionOf",
          sourceFilter: { controllerDefault: "any", excludeSelf: true, kind: ["Digimon"] },
          actions: [{ kind: "SecurityManipulation", op: "trashTop", controller: "opponent", amount: 1 }],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 5, traits: ["Beastkin", "Fallen Angel", "Lust"], cost: 3, isAlternate: true }],
  assemblyRequirement: [{ materials: [{ traits: ["Lust"], count: 3, differentLevels: true }], reduceCost: 5 }],
};

registerIrCard("EX14-059", compiled);

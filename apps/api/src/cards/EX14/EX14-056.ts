import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const sleepOnRageMode: Action[] = [
  {
    kind: "Restrict",
    target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
    restriction: "attack",
    duration: "untilOpponentTurnEnd",
    cost: {
      kind: "place",
      target: {
        filter: {
          controller: "mine",
          zone: "trash",
          nameOrTrait: [{ tokens: ["Belphemon: Rage Mode"], match: "nameExact" }],
        },
        count: 1,
        from: ["trash"],
      },
      raw: "By placing 1 [Belphemon: Rage Mode] from your trash as this Digimon's top digivolution card",
      destination: "digivolutionStack",
      position: "top",
      host: "self",
    },
    optional: true,
    abortOnDecline: true,
  },
  {
    kind: "GrantImmunity",
    target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
    immuneFrom: "opponentEffects",
    duration: "untilOpponentTurnEnd",
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "OnPlay", actions: sleepOnRageMode },
    { trigger: "WhenDigivolving", actions: sleepOnRageMode },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "Replacement",
          event: "wouldBeDeleted",
          mode: "prevent",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          cost: {
            kind: "trash",
            target: { filter: { controller: "mine", zone: "hand" }, count: 2 },
            raw: "by trashing 2 cards in your hand",
          },
          optional: true,
        },
      ],
    },
    {
      trigger: "OpponentsTurn",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenHandTrashed",
          actions: [
            {
              kind: "Suspend",
              target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: "all" },
              optional: true,
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Belphemon: Rage Mode"], cost: 1, isAlternate: true }],
  assemblyRequirement: [{ materials: [{ traits: ["Sloth"], count: 3, differentLevels: true }], reduceCost: 5 }],
};

registerIrCard("EX14-056", compiled);

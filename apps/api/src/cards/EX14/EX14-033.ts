import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const leopardmonName = [{ tokens: ["Leopardmon"], match: "name" as const }];

const returnSourceToUnsuspend: Action[] = [
  {
    kind: "Unsuspend",
    effectTextPart:
      "By returning 1 Digimon card with [Leopardmon] in its name from this Digimon's digivolution cards to the hand, 1 of your Digimon may unsuspend.",
    target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
    cost: {
      kind: "return",
      optional: true,
      target: {
        filter: {
          controller: "mine",
          zone: "digivolutionCards",
          hostFilter: { isSelfRef: true },
          kind: ["Digimon"],
          nameOrTrait: leopardmonName,
        },
        count: 1,
      },
      raw: "By returning 1 Digimon card with [Leopardmon] in its name from this Digimon's digivolution cards to the hand",
    },
    optional: true,
    abortOnDecline: true,
  },
];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [{ keyword: "Rush" }, { keyword: "Piercing" }, { keyword: "Vortex" }],
    },
    {
      trigger: "WhenDigivolving",
      frequency: "OncePerTurn",
      sharedUseKey: "return-leopardmon-unsuspend",
      actions: returnSourceToUnsuspend,
    },
    {
      trigger: "WhenAttacking",
      frequency: "OncePerTurn",
      sharedUseKey: "return-leopardmon-unsuspend",
      actions: returnSourceToUnsuspend,
    },
    {
      trigger: "EndOfAttack",
      actions: [
        {
          kind: "Digivolve",
          effectTextPart: "This Digimon may digivolve into a Digimon card with [Leopardmon] in its name in the hand.",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          into: { controllerDefault: "mine", kind: ["Digimon"], nameOrTrait: leopardmonName },
          from: ["hand"],
          payCost: true,
          optional: true,
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          kind: "Suspend",
          effectTextPart: "Suspend all of your opponent's Digimon and Tamers.",
          target: { filter: { controller: "opponent", kind: ["Digimon", "Tamer"] }, count: "all" },
        },
        {
          kind: "Return",
          effectTextPart:
            "Then, for every 2 suspended Digimon and Tamers, you may return 1 of their Digimon to the top of the deck.",
          target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1, upTo: true },
          to: "deckTop",
          optional: true,
          scaling: {
            per: 2,
            unit: "cards",
            filter: { controllerDefault: "any", suspended: true, kind: ["Digimon", "Tamer"] },
          },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Leopardmon", "Leopardmon (X Antibody)"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-033", compiled);

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import { registerIrCard } from "#api/engine/effects/interpreter";

const thisDigimon: Target = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const smallHand: Condition = { kind: "zoneCount", seat: "mine", zone: "hand", op: "lte", value: 6 };
const boostText =
  "If your hand has 6 or fewer cards, this Digimon gains ＜Security A. +1＞ and +3000 DP until your turn ends.";
const boostAndReturn: Action[] = [
  {
    kind: "GainKeyword",
    effectTextPart: boostText,
    target: thisDigimon,
    keyword: { keyword: "SecurityAttack", amount: 1 },
    duration: "untilYourTurnEnd",
    condition: smallHand,
  },
  {
    kind: "ModifyDP",
    effectTextPart: boostText,
    target: thisDigimon,
    amount: 3000,
    duration: "untilYourTurnEnd",
    condition: smallHand,
  },
  {
    kind: "Return",
    effectTextPart: "Then, return 1 of your opponent's suspended Digimon to the bottom of the deck.",
    target: { filter: { controller: "opponent", kind: ["Digimon"], suspended: true }, count: 1 },
    to: "deckBottom",
  },
];
const battle: Action[] = [
  {
    kind: "Battle",
    attacker: thisDigimon,
    defender: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
    optional: true,
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Piercing" }, { keyword: "Fortitude" }] },
    { trigger: "StartOfYourMainPhase", actions: boostAndReturn },
    { trigger: "OnPlay", actions: boostAndReturn },
    { trigger: "WhenDigivolving", actions: boostAndReturn },
    { trigger: "OnPlay", actions: battle },
    { trigger: "WhenDigivolving", actions: battle },
    { trigger: "WhenAttacking", actions: battle },
    {
      trigger: "OpponentsTurn",
      isInherited: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "whenHandTrashed",
          actions: [
            {
              kind: "Digivolve",
              target: thisDigimon,
              into: {
                controllerDefault: "mine",
                kind: ["Digimon"],
                nameOrTrait: [{ tokens: ["Belphemon: Rage Mode"], match: "nameExact" }],
              },
              from: ["trash"],
              payCost: false,
              cost: {
                kind: "trash",
                target: {
                  filter: {
                    zone: "digivolutionCards",
                    hostFilter: { isSelfRef: true },
                    nameOrTrait: [{ tokens: ["Belphemon: Rage Mode"], match: "nameExact" }],
                  },
                  count: 1,
                },
                raw: "by trashing 1 [Belphemon: Rage Mode] from this Digimon's digivolution cards",
              },
              optional: true,
              abortOnDecline: true,
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Belphemon: Sleep Mode"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-057", compiled);

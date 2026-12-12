import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CardEffect, CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { registerIrCard } from "#api/engine/effects/interpreter";

const armorFormTrait = [{ tokens: ["Armor Form"], match: "trait" as const }];

const opponentDigimon = { controller: "opponent", kind: ["Digimon"] } satisfies Filter;

const activateOptionSide: Action = {
  kind: "CostGatedBlock",
  effectTextPart:
    "By trashing 1 [X Antibody] or card with [Magnamon] in its name or the [Armor Form] trait from this Digimon's digivolution cards, you may activate 1 [Main] effect on this card's Option side.",
  optional: true,
  abortOnDecline: true,
  cost: {
    kind: "trash",
    target: {
      filter: {
        isSelfRef: true,
        zone: "digivolutionCards",
        nameOrTrait: [
          { tokens: ["X Antibody"], match: "nameExact" },
          { tokens: ["Magnamon"], match: "name" },
          ...armorFormTrait,
        ],
      },
      count: 1,
    },
    raw: "By trashing 1 [X Antibody] or card with [Magnamon] in its name or the [Armor Form] trait from this Digimon's digivolution cards",
  },
  actions: [{ kind: "ActivateMain" }],
};

function buildOptionSideEffect(trigger: "WhenDigivolving" | "WhenAttacking"): CardEffect {
  return { trigger, frequency: "OncePerTurn", sharedUseKey: "activate-option-side", actions: [activateOptionSide] };
}

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [
        { keyword: "SecurityAttack", amount: 1, raw: "＜Security A. +1＞" },
        { keyword: "Blocker", raw: "＜Blocker＞" },
        { keyword: "Armor Purge", raw: "＜Armor Purge＞" },
      ],
    },
    {
      trigger: "Rule",
      actions: [
        {
          kind: "GrantStatic",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          grant: "trait",
          tokens: ["Armor Form", "Free"],
        },
      ],
    },
    buildOptionSideEffect("WhenDigivolving"),
    buildOptionSideEffect("WhenAttacking"),
    {
      trigger: "Static",
      actions: [
        {
          kind: "WaiveColorRequirement",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          condition: {
            kind: "youHave",
            filter: { controllerDefault: "mine", zone: ["battleArea", "breeding"], nameOrTrait: armorFormTrait },
            raw: "you have a card with the [Armor Form] trait",
          },
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          kind: "RepeatPerCount",
          effectTextPart:
            "[Main] For each of your opponent's Digimon, activate the effect below: ・Until your opponent's turn ends, 1 of your Digimon gets +3000 DP",
          countSource: "opponentDigimon",
          countFilter: { ...opponentDigimon, zone: "battleArea" },
          action: {
            kind: "ModifyDP",
            target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
            amount: 3000,
            duration: "untilOpponentTurnEnd",
          },
        },
        {
          kind: "RepeatPerCount",
          effectTextPart: "and 1 of their Digimon gets -6000 DP.",
          countSource: "opponentDigimon",
          countFilter: { ...opponentDigimon, zone: "battleArea" },
          action: {
            kind: "ModifyDP",
            target: { filter: opponentDigimon, count: 1 },
            amount: -6000,
            duration: "untilOpponentTurnEnd",
          },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [
    { names: ["Magnamon"], cost: 4, isAlternate: true },
    { traits: ["Armor Form"], baseDpMin: 10000, cost: 4, isAlternate: true },
  ],
};

registerIrCard("BT28-039", compiled);

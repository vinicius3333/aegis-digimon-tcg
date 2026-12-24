import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import { CardColor } from "@aegis/shared/schema/enums";
import { registerIrCard } from "#api/engine/effects/interpreter";

const opponentDigimon: Target = { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 };

function hasColor(color: Exclude<CardColor, CardColor.None>): Condition {
  return {
    kind: "anyOf",
    conditions: [
      { kind: "selfHasMinTrash", count: 1, filter: { controllerDefault: "opponent", colors: [color] } },
      { kind: "selfDigivolutionStackHasColor", filter: { colors: [color] } },
    ],
  };
}

const colorEffects: Action[] = [
  {
    kind: "DeDigivolve",
    effectTextPart:
      "If there's black in your opponent's trash or this Digimon's digivolution cards, ＜De-Digivolve 4＞ 1 of their Digimon.",
    condition: hasColor(CardColor.Black),
    target: opponentDigimon,
    amount: 4,
  },
  {
    kind: "TrashDigivolution",
    effectTextPart: "If blue, trash all cards under 1 of their Digimon or Tamers.",
    condition: hasColor(CardColor.Blue),
    target: { filter: { controller: "opponent", kind: ["Digimon", "Tamer"] }, count: 1 },
    amount: "all",
  },
  {
    kind: "ModifyDP",
    effectTextPart: "If yellow, 1 of their Digimon gets -12000 DP until their turn ends.",
    condition: hasColor(CardColor.Yellow),
    target: opponentDigimon,
    amount: -12000,
    duration: "untilOpponentTurnEnd",
  },
  {
    kind: "SecurityManipulation",
    effectTextPart: "If red, trash their top security card.",
    condition: hasColor(CardColor.Red),
    controller: "opponent",
    op: "trashTop",
    amount: 1,
  },
  {
    kind: "Battle",
    effectTextPart: "If green, this Digimon may battle 1 of their Digimon.",
    condition: hasColor(CardColor.Green),
    attacker: { filter: { isSelfRef: true }, count: 1, isSelf: true },
    defender: opponentDigimon,
    optional: true,
  },
  {
    kind: "Delete",
    effectTextPart: "Then, you may delete 1 Digimon.",
    target: { filter: { controller: "any", kind: ["Digimon"] }, count: 1 },
    optional: true,
  },
];

export const compiled: CompiledCard = {
  effects: [
    { trigger: "OnPlay", frequency: "OncePerTurn", sharedUseKey: "colors", actions: colorEffects },
    { trigger: "WhenDigivolving", frequency: "OncePerTurn", sharedUseKey: "colors", actions: colorEffects },
    { trigger: "WhenAttacking", frequency: "OncePerTurn", sharedUseKey: "colors", actions: colorEffects },
    {
      trigger: "OnDeletion",
      actions: [
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "You may play or use 1 [Seven Great Demon Lords] trait card from your trash without paying the cost.",
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon", "Tamer", "Option"],
              nameOrTrait: [{ tokens: ["Seven Great Demon Lords"], match: "trait" }],
            },
            count: 1,
            upTo: true,
          },
          from: ["trash"],
          chooseDualMode: true,
          payCost: false,
          optional: true,
        },
      ],
    },
  ],
  digivolutionRequirement: [{ levelMin: 5, traits: ["Seven Great Demon Lords"], cost: 5, isAlternate: true }],
  assemblyRequirement: [
    {
      reduceCost: 7,
      materials: [
        {
          traits: ["Pride", "Envy", "Wrath", "Sloth", "Greed", "Gluttony", "Lust", "Seven Great Demon Lords"],
          count: 7,
          differentNames: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-077", compiled);

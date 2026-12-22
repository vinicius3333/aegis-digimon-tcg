import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";
import { slothAttackRedirect } from "#api/cards/EX14/slothAttackRedirect";

const guardAlly: Action[] = [
  {
    kind: "GainKeyword",
    target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
    keyword: { keyword: "Blocker" },
    duration: "untilOpponentTurnEnd",
    cost: {
      kind: "trash",
      target: { filter: { controller: "mine", zone: "hand" }, count: 1 },
      raw: "By trashing 1 card in your hand",
    },
    optional: true,
    abortOnDecline: true,
  },
  {
    kind: "GainKeyword",
    target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1, sameTarget: true },
    keyword: { keyword: "Retaliation" },
    duration: "untilOpponentTurnEnd",
  },
];
export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Security",
      isSecurity: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "whenSecurityBattleEnded",
          once: true,
          actions: [
            {
              kind: "PlayWithoutCost",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              from: ["trash"],
              payCost: false,
            },
          ],
        },
      ],
    },
    { trigger: "OnPlay", actions: guardAlly },
    { trigger: "WhenDigivolving", actions: guardAlly },
    slothAttackRedirect,
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Phascomon"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-029", compiled);

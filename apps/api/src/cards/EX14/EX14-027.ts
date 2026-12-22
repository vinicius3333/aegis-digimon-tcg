import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";
import { slothAttackRedirect } from "#api/cards/EX14/slothAttackRedirect";

const search: Action[] = [
  {
    kind: "RevealAdd",
    revealCount: 3,
    add: [
      {
        filter: {
          controllerDefault: "mine",
          nameOrTrait: [
            { tokens: ["Belphemon"], match: "text" },
            { tokens: ["Wizard", "Dark Animal", "Puppet", "Sloth"], match: "trait" },
          ],
        },
        count: 1,
        to: "hand",
      },
    ],
    rest: "deckBottom",
  },
  { kind: "Trash", target: { filter: { controller: "mine", zone: "hand" }, count: 1 } },
];
export const compiled: CompiledCard = {
  effects: [{ trigger: "WhenMoving", actions: search }, { trigger: "OnPlay", actions: search }, slothAttackRedirect],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["Kapurimon"], cost: 0, isAlternate: true }],
};

registerIrCard("EX14-027", compiled);

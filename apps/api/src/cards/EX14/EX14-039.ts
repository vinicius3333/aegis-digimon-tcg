import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";
import { lustLeaveGuard } from "#api/cards/EX14/lustLeaveGuard";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "RevealAdd",
          revealCount: 3,
          add: [
            {
              effectTextPart: "Add 1 card with [Lilithmon] in its text",
              filter: { controllerDefault: "mine", nameOrTrait: [{ tokens: ["Lilithmon"], match: "text" }] },
              count: 1,
              to: "hand",
            },
            {
              effectTextPart:
                "1 card with the [Wizard], [Dark Animal], [Fallen Angel] or [Lust] trait among them to the hand.",
              filter: {
                controllerDefault: "mine",
                nameOrTrait: [{ tokens: ["Wizard", "Dark Animal", "Fallen Angel", "Lust"], match: "trait" }],
              },
              count: 1,
              to: "hand",
            },
          ],
          rest: "deckBottom",
        },
        {
          kind: "Trash",
          effectTextPart: "Then, trash 1 card in your hand.",
          target: { filter: { controller: "mine", zone: "hand" }, count: 1 },
        },
      ],
    },
    lustLeaveGuard,
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-039", compiled);

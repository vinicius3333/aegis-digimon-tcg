import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "OpponentsTurn",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenOpponentAttacks",
          actions: [
            {
              kind: "RedirectAttack",
              effectTextPart:
                "You may change the attack target to 1 of your suspended [Beast], [Beastkin] or [Royal Knight] trait Digimon.",
              target: {
                filter: {
                  controller: "mine",
                  suspended: true,
                  kind: ["Digimon"],
                  nameOrTrait: [{ tokens: ["Beast", "Beastkin", "Royal Knight"], match: "trait" }],
                },
                count: 1,
              },
              optional: true,
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-002", compiled);

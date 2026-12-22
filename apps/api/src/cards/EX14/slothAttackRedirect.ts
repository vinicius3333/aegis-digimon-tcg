import type { CardEffect } from "@aegis/shared/effects/ir/card";

export const slothAttackRedirect: CardEffect = {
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
          target: {
            filter: { isSelfRef: true, nameOrTrait: [{ tokens: ["Belphemon"], match: "text" }] },
            count: 1,
            isSelf: true,
          },
          cost: {
            kind: "trash",
            target: { filter: { controller: "mine", zone: "hand" }, count: 1 },
            raw: "by trashing 1 card in your hand",
          },
          optional: true,
          abortOnDecline: true,
        },
      ],
    },
  ],
};

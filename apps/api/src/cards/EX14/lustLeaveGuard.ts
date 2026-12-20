import type { CardEffect } from "@aegis/shared/effects/ir/card";

export const lustLeaveGuard: CardEffect = {
  trigger: "AllTurns",
  frequency: "OncePerTurn",
  isInherited: true,
  actions: [
    {
      kind: "Replacement",
      event: "wouldLeavePlay",
      mode: "prevent",
      leaveCause: "otherThanYourEffect",
      sourceFilter: {
        isSelfRef: true,
        nameOrTrait: [
          { tokens: ["Lilithmon"], match: "name" },
          { tokens: ["Fallen Angel", "Lust"], match: "trait" },
        ],
      },
      actions: [],
      cost: {
        kind: "deleteOwn",
        target: { filter: { controller: "mine", excludeSelf: true, kind: ["Digimon"] }, count: 1 },
        raw: "by deleting 1 of your other Digimon",
      },
      raw: "When this Digimon with [Lilithmon] in its name or the [Fallen Angel] or [Lust] trait would leave the battle area other than by your effects, by deleting 1 of your other Digimon, it doesn't leave",
    },
  ],
};

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { RevealAddAction } from "@aegis/shared/effects/ir/actions/reveal";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Params = {
  steps: FoldedClause;
  revealCount: number;
  controller: "any" | "mine" | "opponent";
  rest: RevealAddAction["rest"] | undefined;
};

const rivals = String.raw`(?:your opponent's|their) (?<rivals>\{cards\})`;
const chosen = String.raw`# (?<chosen>\{cards\}) among them`;
const worth = new RegExp(
  `^choose ${chosen},? ?and delete up to (?:its|that card's) play cost's total worth of ${rivals}$`,
);
const single = [
  new RegExp(
    `^choose ${chosen},? ?and delete # of ${rivals} whose play cost is less than or equal to (?:the chosen card's|its) play cost$`,
  ),
  new RegExp(`^delete # of ${rivals} with as (?:high or lower|much or less) (?:a )?play cost as ${chosen}$`),
];

export function readRevealedBudget({ steps, revealCount, controller, rest }: Params): Action | undefined {
  const total = matchFoldedClause({ clause: steps, pattern: worth });
  const one = single.map((pattern) => matchFoldedClause({ clause: steps, pattern })).find(Boolean);
  const printed = total ?? one;
  const [chooseFilter] = printed?.chosen?.filters ?? [];
  const [target] = printed?.rivals?.filters ?? [];
  if (!chooseFilter || !target || !isFieldFilter(target) || !rest || controller === "any") {
    return undefined;
  }
  return steps.values.every((count) => count === 1)
    ? {
        kind: "RevealChooseDeleteBudget",
        revealCount,
        revealController: controller,
        chooseFilter,
        deleteFilter: { ...target, controller: "opponent" },
        ...(one ? { deleteCount: 1 } : { upTo: true }),
        returnRevealed: rest === "deckBottomAnyOrder" ? "deckBottom" : rest,
        ...(rest === "deckTopOrBottom" && { returnOrder: "controllerChoice" }),
      }
    : undefined;
}

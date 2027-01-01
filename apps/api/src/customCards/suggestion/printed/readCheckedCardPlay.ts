import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const played =
  /^if (?:that card|it) is (?:an? )?(?<cards>\{cards\}),(?<choice>you may )?play (?:it|that card) without battling and without paying the cost$/;

export function readCheckedCardPlay(clause: FoldedClause): Action | undefined {
  const { cards, choice } = matchFoldedClause({ clause, pattern: played }) ?? {};
  const [filter] = cards?.filters ?? [];
  return filter && isFieldFilter(filter)
    ? {
        kind: "PlayWithoutCost",
        target: { filter: { ...filter, controllerDefault: "mine", isRevealedSecurityCard: true }, count: 1 },
        from: ["security"],
        payCost: false,
        ...(choice && { optional: true }),
      }
    : undefined;
}

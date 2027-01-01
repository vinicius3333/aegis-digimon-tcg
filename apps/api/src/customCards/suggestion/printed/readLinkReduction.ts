import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const reduced =
  /^when(?:ever)? (?:an? )?(?<cards>\{cards\}) would (?:link|be linked) to this digimon,(?<choice>you may )?reduce the (?:link )?cost by (?<amount>#)$/;

export function readLinkReduction(clause: FoldedClause): Action | undefined {
  const { cards, choice, amount: printed } = matchFoldedClause({ clause, pattern: reduced }) ?? {};
  const amount = getPrintedCount(printed);
  const { nameOrTrait = [], ...others } = cards?.filters[0] ?? {};
  const isTraitOnly = nameOrTrait.length > 0 && nameOrTrait.every(({ match }) => match === "trait");
  return amount !== undefined && isTraitOnly && Object.keys(others).length === 0
    ? {
        kind: "GrantLinkCostReduction",
        target: selfTarget,
        amount,
        whenLinkingTrait: nameOrTrait.flatMap(({ tokens }) => tokens),
        duration: "permanent",
        ...(choice && { optionalAtDeclaration: true }),
      }
    : undefined;
}

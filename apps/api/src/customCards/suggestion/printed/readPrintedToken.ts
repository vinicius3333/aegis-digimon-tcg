import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { resolveTokenCardId } from "@aegis/shared/cards/tokens";
import { describeToken } from "#api/customCards/suggestion/printed/describeToken";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const played =
  /^(?:(?<choice>you may )|(?<rival>they |your opponent ))?plays? (?<token>#(?: of the)? \[\*\]) tokens?(?:(?:,|,?and | and )(?<other># \[\*\]) tokens?)?(?<suspended> suspended)?(?: to (?<seat>your|your opponent's) battle area)?(?: without paying the cost)?$/;

export function readPrintedToken(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: played });
  const [count, name] = printed?.token?.values ?? [];
  const [otherCount, otherName] = printed?.other?.values ?? [];
  const tokens = [name, ...(printed?.other ? [otherName] : [])]
    .map(getTokenName)
    .filter((token) => token !== undefined);
  const isKnown = tokens.length === (printed?.other ? 2 : 1) && (!printed?.other || otherCount === count);
  const isGiven = printed?.seat?.text === "your opponent's";
  return printed && isKnown && !(printed.rival && printed.seat) && typeof count === "number" && count > 0
    ? {
        kind: "PlayToken",
        tokens: tokens.map(describeToken),
        count,
        payCost: false,
        ...(printed.rival && { controller: "mine" }),
        ...((printed.rival || isGiven) && { placedAs: "opponentDigimon" }),
        ...(printed.suspended && { suspended: true }),
        ...(printed.choice && { optional: true }),
      }
    : undefined;
}

function getTokenName(name: string | number | undefined): string | undefined {
  return [String(name), `${name} Token`].find((wording) => resolveTokenCardId(wording));
}

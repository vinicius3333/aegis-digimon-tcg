import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { resolveTokenCardId } from "@aegis/shared/cards/tokens";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const played =
  /^(?<choice>you may )?play (?<token>#(?: of the)? \[\*\]) tokens?(?:(?:,|,?and | and )(?<other># \[\*\]) tokens?)?(?<suspended> suspended)?(?: without paying the cost)?$/;

export function readPrintedToken(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: played });
  const [count, name] = printed?.token?.values ?? [];
  const [otherCount, otherName] = printed?.other?.values ?? [];
  const tokens = [name, ...(printed?.other ? [otherName] : [])]
    .map(getTokenName)
    .filter((token) => token !== undefined);
  const isKnown = tokens.length === (printed?.other ? 2 : 1) && (!printed?.other || otherCount === count);
  return printed && isKnown && typeof count === "number" && count > 0
    ? {
        kind: "PlayToken",
        tokens,
        count,
        payCost: false,
        ...(printed.suspended && { suspended: true }),
        ...(printed.choice && { optional: true }),
      }
    : undefined;
}

function getTokenName(name: string | number | undefined): string | undefined {
  const letters = String(name)
    .normalize("NFD")
    .replace(/[^A-Za-z]/g, "");
  return [String(name), `${name} Token`, `${letters} Token`].find((wording) => resolveTokenCardId(wording));
}

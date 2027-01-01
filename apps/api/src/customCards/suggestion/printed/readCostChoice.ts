import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";

type Params = PrintedPartParams & Pick<ReadingContext, "event">;
type Pair = Record<"first" | "second", FoldedClause>;

const verb = /^(?<verb>[a-z]+ing )(?<object>.+)$/;
const placedAgain = /^(?<verb>[a-z]+ing )it (?<rest>.+)$/;
const returned = /^returning .+(?<place> to (?:hand|the (?:top|bottom) of (?:the|your) deck))$/;

export function readCostChoice({ clause, ...context }: Params): Cost[] | undefined {
  for (const { index } of clause.text.matchAll(/ or /g)) {
    const { first, second } =
      matchFoldedClause({ clause, pattern: new RegExp(`^(?<first>.{${index}}) or (?<second>.+)$`) }) ?? {};
    const pair = first && second && completeChoice({ first, second });
    const costs = pair && [pair.first, pair.second].map((single) => readPrintedCost({ clause: single, ...context }));
    const known = costs?.filter((cost) => cost !== undefined) ?? [];
    if (known.length === 2) {
      return known;
    }
  }
  return undefined;
}

function completeChoice({ first, second }: Pair): Pair | undefined {
  const paid = matchFoldedClause({ clause: first, pattern: verb });
  if (!paid?.verb || !paid.object) {
    return undefined;
  }
  const again = matchFoldedClause({ clause: second, pattern: placedAgain });
  if (again?.verb && again.rest) {
    return { first, second: joinClauses([again.verb, paid.object, { ...again.rest, text: ` ${again.rest.text}` }]) };
  }
  const isVerbShared = !verb.test(second.text);
  const other = isVerbShared ? joinClauses([paid.verb, second]) : second;
  const { place } = matchFoldedClause({ clause: other, pattern: returned }) ?? {};
  return {
    first: isVerbShared && place && !returned.test(first.text) ? joinClauses([first, place]) : first,
    second: other,
  };
}

function joinClauses(clauses: readonly FoldedClause[]): FoldedClause {
  return {
    text: clauses.map(({ text }) => text).join(""),
    values: clauses.flatMap(({ values }) => values),
    filters: clauses.flatMap(({ filters }) => filters),
  };
}

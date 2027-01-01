import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { playSourcePatterns } from "#api/customCards/suggestion/printed/playSourcePatterns";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";

type Params = { clause: FoldedClause; subject?: Target };

const { any: place } = playSourcePatterns;
const paired = new RegExp(
  String.raw`^(?<lead>(?:you may )?play )(?:(?<each>#) (?:each of|of each) (?<either>\{cards\}) and (?<other>\{cards\})|(?<first># \{cards\})(?: from (?<firstSource>${place}))? and (?<second># \{cards\})) from (?<source>${place})(?<terms>[^.]*)$`,
);

export function readPairedPlay({ clause, subject }: Params): Action[] | undefined {
  const { lead, each, either, other, first, firstSource, second, source, terms } =
    matchFoldedClause({ clause, pattern: paired }) ?? {};
  if (!lead || !source || !terms) {
    return undefined;
  }
  const from = { text: " from ", values: [], filters: [] };
  const space = { ...from, text: " " };
  const played =
    each && either && other
      ? [
          [each, space, either],
          [each, space, other],
        ]
      : [first ? [first] : [], second ? [second] : []];
  const actions = played.map((cards, position) =>
    readPrintedPlay({
      clause: joinClauses([lead, ...cards, from, (position === 0 && firstSource) || source, terms]),
      subject,
    }),
  );
  const known = actions.filter((action) => action !== undefined);
  return known.length === actions.length ? known : undefined;
}

function joinClauses(parts: readonly FoldedClause[]): FoldedClause {
  return {
    text: parts.map(({ text }) => text).join(""),
    values: parts.flatMap(({ values }) => values),
    filters: parts.flatMap(({ filters }) => filters),
  };
}

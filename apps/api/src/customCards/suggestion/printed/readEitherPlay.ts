import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { playSourcePatterns } from "#api/customCards/suggestion/printed/playSourcePatterns";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";
import { readSubjectCondition } from "#api/customCards/suggestion/printed/readSubjectCondition";

type Params = { clause: FoldedClause; subject?: Target; isAttacker?: boolean };

const { any: place } = playSourcePatterns;
const fact = String.raw`(?:it|that digimon) (?:has|is) [^.,]{1,120}?`;
const either = new RegExp(
  String.raw`^(?<choice>you may )?play (?<first># \{cards\})(?: if (?<firstFact>${fact})| from (?<firstSource>${place})) or (?<second># \{cards\})(?: if (?<secondFact>${fact}))? from (?<source>${place})(?<terms> [^.]*)$`,
);

const play: FoldedClause = { text: "play ", values: [], filters: [] };
const link: FoldedClause = { text: " from ", values: [], filters: [] };

export function readEitherPlay({ clause, subject, isAttacker }: Params): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: either });
  const { choice, first, firstFact, firstSource, second, secondFact, source, terms } = printed ?? {};
  if (!first || !second || !source || !terms || Boolean(firstFact) !== Boolean(secondFact)) {
    return undefined;
  }
  const isTested = subject?.sourceRef === "triggerSubject";
  const [chosen, other] = [
    { cards: first, from: firstSource ?? source },
    { cards: second, from: source },
  ].map(({ cards, from }) => readPrintedPlay({ clause: joinFoldedClauses([play, cards, link, from, terms]), subject }));
  const conditions = [firstFact, secondFact]
    .filter((stated) => stated !== undefined)
    .map((stated) => (isTested ? readSubjectCondition({ clause: stated, isAttacker }) : undefined));
  const known = conditions.filter((condition): condition is Condition => condition !== undefined);
  return chosen && other && known.length === conditions.length
    ? {
        kind: "Modal",
        choose: 1,
        options: [[chosen], [other]],
        ...(known.length > 0 && { optionConditions: known }),
        ...(choice && { optional: true }),
      }
    : undefined;
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";

type Params = { clause: FoldedClause; subject?: Target };

const played = /^(?<choice>you may )?(?<play>play .+) to the field(?<terms> (?:without paying the cost|with .+))$/;

export function readFieldPlay({ clause, subject }: Params): Action | undefined {
  const { choice, play, terms } = matchFoldedClause({ clause, pattern: played }) ?? {};
  if (!play || !terms) {
    return undefined;
  }
  const areas = ["", " to your breeding area"].map((place) =>
    readPrintedPlay({
      clause: {
        text: `${play.text}${place}${terms.text}`,
        values: [...play.values, ...terms.values],
        filters: [...play.filters, ...terms.filters],
      },
      subject,
    }),
  );
  const [battle, breeding] = areas;
  const isSingle = [battle, breeding].every(
    (action) => action?.kind === "PlayWithoutCost" && action.target.count === 1 && !action.target.upTo,
  );
  return battle && breeding && isSingle
    ? {
        kind: "Modal",
        choose: 1,
        options: [[battle], [breeding]],
        labels: ["Battle area", "Breeding area"],
        optionConditions: [null, { kind: "youHaveNone", filter: { controller: "mine", zone: "breeding" } }],
        ...(choice && { optional: true }),
      }
    : undefined;
}

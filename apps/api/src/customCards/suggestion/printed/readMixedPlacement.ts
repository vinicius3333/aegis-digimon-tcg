import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const bindHostAs = "placedHost";
const trackCount = "placedCards";
const mixed =
  /^by placing (?<cards># \{cards\}) from your battle area or link cards or trash as (?<host># of your \{cards\})'s bottom digivolution cards,(?<rest>that digimon .+)$/;

export function readMixedPlacement(clause: FoldedClause): Action[] | undefined {
  const { cards, host, rest } = matchFoldedClause({ clause, pattern: mixed }) ?? {};
  const count = getPrintedCount(cards);
  const [filter] = cards?.filters ?? [];
  const destination = readPrintedTarget({ clause: host });
  const subject: Target = { filter: { boundRef: bindHostAs }, count: 1 };
  const digivolution = rest && readPrintedDigivolution({ clause: rest, subject });
  if (!filter || !isFieldFilter(filter) || count === undefined || destination?.count !== 1) {
    return undefined;
  }
  return digivolution?.kind === "Digivolve" && digivolution.optional
    ? [
        {
          kind: "PlaceUnder",
          target: { filter: { ...filter, controller: "mine" }, count },
          destination,
          bindHostAs,
          mixedSources: { battleAreaPermanents: true, linkedCards: true, trash: true },
          position: "bottom",
          order: "any",
          trackCount,
          effectTextPart: costMarks.acted,
          optional: true,
          abortOnDecline: true,
        } as Action,
        { ...digivolution, condition: { kind: "namedCountAtLeast", countSource: trackCount, count } },
      ]
    : undefined;
}

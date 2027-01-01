import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isPlayableFilter } from "#api/customCards/suggestion/printed/isPlayableFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const bindAs = "playHost";
const hosted =
  /^(?<choice>you may )?play (?<upTo>up to )?(?<cards># \{cards\}) from (?<host># of your \{cards\})'s digivolution cards(?<suspended> suspended)? without paying the cost$/;

export function readHostedPlay(clause: FoldedClause): Action[] | undefined {
  const { choice, upTo, cards, host, suspended } = matchFoldedClause({ clause, pattern: hosted }) ?? {};
  const count = getPrintedCount(cards);
  const [filter] = cards?.filters ?? [];
  const target = readPrintedTarget({ clause: host });
  if (count === undefined || count < 2 || !filter || !isPlayableFilter(filter) || target?.count !== 1) {
    return undefined;
  }
  return [
    {
      kind: "SelectBind",
      target: { ...target, filter: { ...target.filter, digivolutionCards: "hasAny" }, bindAs },
      ...(choice && { optional: true, abortOnDecline: true }),
    },
    {
      kind: "PlayWithoutCost",
      target: {
        filter: { ...filter, controller: "mine", hostFilter: { boundRef: bindAs } },
        count,
        ...(upTo && { upTo: true }),
      },
      from: ["digivolutionCards"],
      payCost: false,
      ...(suspended && { suspended: true }),
    },
  ];
}

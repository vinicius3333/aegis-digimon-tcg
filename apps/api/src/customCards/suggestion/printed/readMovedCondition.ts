import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getCountedMove } from "#api/customCards/suggestion/printed/getCountedMove";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import {
  type PrintedForm,
  type PrintedGroups,
  readFirstMatch,
} from "#api/customCards/suggestion/printed/readFirstMatch";

const done = "(?<verb>deleted|placed|returned|suspended|trashed)";
const moved = String.raw`(?<count>#)(?<least> or more)? (?:cards?|(?<cards>\{cards\}))`;

const forms: readonly PrintedForm<Condition>[] = [
  [new RegExp(`^you ${done} ${moved} this way$`), readMovedCount],
  [new RegExp(`^${moved} (?:was|were) ${done} this way$`), readMovedCount],
];

export function readMovedCondition(clause: FoldedClause): Condition | undefined {
  return readFirstMatch({ clause, forms });
}

function readMovedCount({ verb, count: printed, least, cards }: PrintedGroups): Condition | undefined {
  const count = getPrintedCount(printed);
  const countSource = getCountedMove(verb?.text);
  const [filter] = cards?.filters ?? [];
  if (count === undefined || !countSource) {
    return undefined;
  }
  const reached: Condition = { kind: "namedCountAtLeast", countSource, count, ...(filter && { filter }) };
  return least
    ? reached
    : { kind: "allOf", conditions: [reached, { kind: "not", condition: { ...reached, count: count + 1 } }] };
}

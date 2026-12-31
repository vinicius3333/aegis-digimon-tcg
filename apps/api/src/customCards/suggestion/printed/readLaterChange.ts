import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";

const later =
  /^(?<first>(?<target>all of your \{cards\}) (?:gains?|gets?) [^.]+?)[. ]while (?<condition>[^.]+),they (?<change>(?:gain|get) [^.]+)$/;

export function readLaterChange(clause: FoldedClause): Action[] | undefined {
  const { first, target, condition: printed, change } = matchFoldedClause({ clause, pattern: later }) ?? {};
  const condition = printed && readPrintedCondition(printed);
  if (!first || !target || !change || !condition) {
    return undefined;
  }
  const again = {
    text: `${target.text} ${change.text}`,
    values: [...target.values, ...change.values],
    filters: [...target.filters, ...change.filters],
  };
  const [usual, added] = [first, again].map((part) => readGrantedChanges({ clause: part, isContinuous: true }));
  return usual && added && [...usual, ...added.map((action) => ({ ...action, condition }) as Action)];
}

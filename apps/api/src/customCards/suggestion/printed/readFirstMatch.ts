import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

export type PrintedGroups = Record<string, FoldedClause | undefined>;
export type PrintedForm<Result> = readonly [
  pattern: RegExp,
  read: (groups: PrintedGroups, subject?: Target) => Result | undefined,
];

type Params<Result> = { clause: FoldedClause; forms: readonly PrintedForm<Result>[]; subject?: Target };

export function readFirstMatch<Result>({ clause, forms, subject }: Params<Result>): Result | undefined {
  for (const [pattern, read] of forms) {
    const groups = matchFoldedClause({ clause, pattern });
    const result = groups && read(groups, subject);
    if (result !== undefined) {
      return result;
    }
  }
  return undefined;
}

import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { clause: FoldedClause; subject: Target | undefined };

export function readGrantTargets({ clause, subject }: Params): Target[] | undefined {
  const shared = matchFoldedClause({ clause, pattern: /^this digimon and (?<other># of your \{cards\})$/ });
  const other = readPrintedTarget({ clause: shared?.other });
  if (other) {
    return [selfTarget, { ...other, filter: { ...other.filter, excludeSelf: true } }];
  }
  const target = readPrintedTarget({ clause, subject });
  return target && [target];
}

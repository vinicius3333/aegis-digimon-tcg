import type { KeywordRef } from "@aegis/shared/effects/ir/keywords";
import { grantKeywords } from "#api/customCards/suggestion/grantKeywords";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

export function readPrintedKeyword(clause: FoldedClause): KeywordRef | undefined {
  const sign = /^<security attack ([+-])#>$/.exec(clause.text)?.[1];
  const amount = getPrintedCount(clause);
  if (sign && amount) {
    return { keyword: "SecurityAttack", amount: sign === "-" ? -amount : amount };
  }
  const [granted] = grantKeywords({ keywords: clause.text, target: selfTarget, duration: "forTheTurn" }) ?? [];
  return granted?.kind === "GainKeyword" ? granted.keyword : undefined;
}

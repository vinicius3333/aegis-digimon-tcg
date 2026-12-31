import type { KeywordRef } from "@aegis/shared/effects/ir/keywords";
import { grantableKeywords } from "#api/customCards/suggestion/grantableKeywords";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";

export function readPrintedKeyword(clause: FoldedClause): KeywordRef | undefined {
  const sign = /^<security attack ([+-])#>$/.exec(clause.text)?.[1];
  const amount = getPrintedCount(clause);
  if (sign && amount) {
    return { keyword: "SecurityAttack", amount: sign === "-" ? -amount : amount };
  }
  const keyword = grantableKeywords.find((grantable) => `<${grantable.toLowerCase()}>` === clause.text);
  return keyword && { keyword };
}

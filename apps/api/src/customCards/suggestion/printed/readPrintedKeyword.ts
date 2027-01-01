import type { KeywordRef } from "@aegis/shared/effects/ir/keywords";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { grantableKeywords } from "#api/customCards/suggestion/grantableKeywords";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";

const color = "(?:red|blue|yellow|green|black|purple|white)";
const decoy = new RegExp(String.raw`^<decoy ?\((?<guarded>${color}(?:/${color})*|\[\*\](?:/\[\*\])*(?: ?trait)?)\)>$`);

export function readPrintedKeyword(clause: FoldedClause): KeywordRef | undefined {
  const sign = /^<security attack ([+-])#>$/.exec(clause.text)?.[1];
  const amount = getPrintedCount(clause);
  if (sign && amount) {
    return { keyword: "SecurityAttack", amount: sign === "-" ? -amount : amount };
  }
  const guarded = decoy.exec(clause.text)?.groups?.guarded;
  if (guarded) {
    return { keyword: "Decoy", raw: `＜Decoy (${printGuarded({ guarded, names: clause.values })})＞` };
  }
  if (/^<link \+#>$/.test(clause.text) && amount) {
    return { keyword: "Link", amount };
  }
  const keyword = grantableKeywords.find((grantable) => `<${grantable.toLowerCase()}>` === clause.text);
  return keyword && { keyword };
}

type GuardedParams = { guarded: string; names: FoldedClause["values"] };

function printGuarded({ guarded, names }: GuardedParams): string {
  let next = 0;
  return guarded.replace(/ ?trait$/, " trait").replace(/\[\*\]|[a-z]+/g, (token) => {
    if (token === "[*]") {
      next += 1;
      return `[${names[next - 1]}]`;
    }
    return token === "trait" ? token : getColor(token);
  });
}

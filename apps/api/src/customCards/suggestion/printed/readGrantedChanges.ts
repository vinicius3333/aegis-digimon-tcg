import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedKeyword } from "#api/customCards/suggestion/printed/readPrintedKeyword";
import { readPrintedLimit } from "#api/customCards/suggestion/printed/readPrintedLimit";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const { duration, target } = printedPatterns;
const change = "(?:[+-]# dp|<[^<>]+>|can't (?:(?! and )[a-z '])+?)";
const changes = `(?<changes>${change}(?:(?:,| and |,and )(?:gets? |gains? )?${change})*)`;
const lasting = `(?: (?<duration>${duration}))?`;
const wordings = [
  `(?<target>${target}) (?:gets? |gains? |(?=can't))${changes}`,
  `give (?<target>${target}) ${changes}`,
  `to (?<target>${target}),give ${changes}`,
].flatMap((wording) => [
  new RegExp(`^(?:(?<count>for (?:each|every) [^,]+),)?${wording}${lasting}$`),
  new RegExp(`^${wording}${lasting} (?<count>for (?:each|every) .+)$`),
]);
const separator = /(?:,| and |,and )(?:gets? |gains? )?/;

export function readGrantedChanges({ clause, subject, isContinuous }: PrintedPartParams): Action[] | undefined {
  for (const pattern of wordings) {
    const printed = matchFoldedClause({ clause, pattern });
    if (!printed?.changes) {
      continue;
    }
    const affected = readPrintedTarget({ clause: printed.target, subject });
    const lasts = readPrintedDuration({ clause: printed.duration, isContinuous });
    const scaling = printed.count && readPrintedScaling(printed.count);
    const parts = splitChanges(printed.changes);
    const isWide = affected?.count === "all";
    if (
      !affected ||
      !lasts ||
      (printed.count && (!scaling || parts.length > 1 || !parts[0]?.text.endsWith(" dp"))) ||
      (isContinuous && !isWide && !affected.isSelf)
    ) {
      return undefined;
    }
    const isChosen = !isWide && !affected.isSelf && affected.sourceRef === undefined;
    const repeated: Target = isChosen ? { filter: {}, count: affected.count, sameTarget: true } : affected;
    const actions = parts.map((part, position): Action[] | undefined => {
      const terms = { target: position > 0 ? repeated : affected, duration: lasts };
      const wide = isWide && !isContinuous && { playerWide: true };
      const [amount] = part.values;
      if (part.text.endsWith(" dp")) {
        return typeof amount === "number" && amount > 0
          ? [
              {
                kind: "ModifyDP",
                amount: part.text.startsWith("-") ? -amount : amount,
                ...terms,
                ...wide,
                ...(scaling && { scaling }),
              },
            ]
          : undefined;
      }
      if (part.text.startsWith("can't")) {
        return readPrintedLimit({ text: part.text, ...terms });
      }
      const keyword = readPrintedKeyword(part);
      return keyword && [{ kind: "GainKeyword", keyword, ...terms, ...wide }];
    });
    const known = actions.filter((action) => action !== undefined);
    return known.length === actions.length ? known.flat() : undefined;
  }
  return undefined;
}

function splitChanges({ text, values }: FoldedClause): FoldedClause[] {
  let next = 0;
  return text.split(separator).map((part) => {
    const count = part.match(/#/g)?.length ?? 0;
    next += count;
    return { text: part.trim(), values: values.slice(next - count, next), filters: [] };
  });
}

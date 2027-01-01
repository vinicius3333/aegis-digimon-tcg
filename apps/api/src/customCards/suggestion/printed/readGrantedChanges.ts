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
import { repeatTarget } from "#api/customCards/suggestion/printed/repeatTarget";

const { duration, target } = printedPatterns;
const change =
  "(?:[+-]# dp|<[^<>]+>|can't (?:(?! and (?!\\[))[a-z '[\\]])+?|(?:isn't|aren't) affected by (?:(?! and )[a-z '<>{}-])+?)";
const changes = `(?<changes>${change}(?:(?:,| and |,and )(?:gets? |gains? )?${change})*)`;
const lasting = `(?:[ ,](?<duration>${duration}))?`;
const wordings = [
  `(?<target>${target})(?<field> on the field)?(?: all)?(?: |,(?=gets?|gains?))(?<choice>may )?(?:gets? |gains? |(?=can't|isn't|aren't))${changes}`,
  `(?<choice>you may )?have (?<target>${target}) (?:get|gain) ${changes}`,
  `give (?<target>${target}) ${changes}`,
  `to (?<target>${target}),give ${changes}`,
].flatMap((wording) => [
  new RegExp(`^(?:(?<count>for (?:each|every) [^,]+),)?${wording}${lasting}$`),
  new RegExp(`^${wording}${lasting} (?<count>for (?:each|every) .+)$`),
]);
const separator = /(?:,and | and (?!\[)|,)(?:gets? |gains? )?/;

export function readGrantedChanges({ clause, subject, isContinuous }: PrintedPartParams): Action[] | undefined {
  for (const pattern of wordings) {
    const printed = matchFoldedClause({ clause, pattern });
    if (!printed?.changes) {
      continue;
    }
    const chosen = readPrintedTarget({ clause: printed.target, subject });
    const affected = printed.field ? chosen && includeBreeding(chosen) : chosen;
    const lasts = readPrintedDuration({ clause: printed.duration, isContinuous });
    const scaling = printed.count && readPrintedScaling(printed.count);
    const parts = splitChanges(printed.changes);
    const isWide = affected?.count === "all";
    if (
      !affected ||
      !lasts ||
      (printed.count && (!scaling || parts.length > 1 || !parts[0]?.text.endsWith(" dp"))) ||
      (printed.field && (isContinuous || parts.some(({ text }) => !text.endsWith(" dp")))) ||
      (isContinuous && !isWide && !affected.isSelf) ||
      (printed.choice && isContinuous)
    ) {
      return undefined;
    }
    const repeated = repeatTarget(affected);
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
      if (/^(?:can't|isn't|aren't) /.test(part.text)) {
        return readPrintedLimit({ change: part, ...terms });
      }
      const keyword = readPrintedKeyword(part);
      return keyword && [{ kind: "GainKeyword", keyword, ...terms, ...wide }];
    });
    const known = actions.filter((action) => action !== undefined);
    if (known.length < actions.length) {
      return undefined;
    }
    return printed.choice ? makeOptional(known.flat()) : known.flat();
  }
  return undefined;
}

function includeBreeding(chosen: Target): Target | undefined {
  return chosen.filter.controller && { ...chosen, filter: { ...chosen.filter, zone: ["battleArea", "breeding"] } };
}

function makeOptional(actions: Action[]): Action[] {
  const [action] = actions;
  return action && actions.length === 1
    ? [{ ...action, optional: true } as Action]
    : [{ kind: "Modal", choose: 1, optional: true, options: [actions] }];
}

function splitChanges({ text, values, filters }: FoldedClause): FoldedClause[] {
  let [nextValue, nextFilter] = [0, 0];
  return text.split(separator).map((part) => {
    const [valueStart, filterStart] = [nextValue, nextFilter];
    nextValue += part.match(/#/g)?.length ?? 0;
    nextFilter += part.match(/\{cards\}/g)?.length ?? 0;
    return {
      text: part.trim(),
      values: values.slice(valueStart, nextValue),
      filters: filters.slice(filterStart, nextFilter),
    };
  });
}

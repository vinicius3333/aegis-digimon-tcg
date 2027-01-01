import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { countedPronoun } from "#api/customCards/suggestion/printed/countedPronoun";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type ScaledClause = {
  scaling: Scaling;
  rest: ClauseTemplate;
  isRepeated: boolean;
  isTrailing: boolean;
  isOptional?: boolean;
  isPronoun: boolean;
};

const laterSentence = /[.>]then\b|,then\b|\.(?=.)/;
const repeatedEffect = /^(?<optional>you may )?activate the (?:effect below|following effect)[.:]?・ ?/;
const choiceHeading = /^(?:you may )?activate # of the (?:following effects|effects below)[.:]?・/;
const separator = /,(?!\[|(?:or|and|other than)\b)/g;
const trailingCount = new RegExp(
  `^(?<rest>[^.]+?),? ?(?<count>\\bfor (?:each|every)\\b[^.]+?)(?: (?<duration>until [a-z' ]+|${printedPatterns.duration}))?$`,
);

export function splitScaledClause(clause: ClauseTemplate): ScaledClause | undefined {
  const { template } = clause;
  return /^for (?:each|every)\b/.test(template) ? splitLeadingCount(clause) : splitTrailingCount(clause);
}

function splitLeadingCount(clause: ClauseTemplate): ScaledClause | undefined {
  for (const { index } of clause.template.matchAll(separator)) {
    const scaling = readPrintedScaling(foldClause(sliceClauseTemplate({ clause, start: 0, end: index })));
    if (!scaling) {
      continue;
    }
    const rest = sliceClauseTemplate({ clause, start: index + 1 });
    const { 0: header, groups } = repeatedEffect.exec(rest.template) ?? {};
    const repeated = header ? sliceClauseTemplate({ clause: rest, start: header.length }) : rest;
    const isUnclear =
      !choiceHeading.test(repeated.template) &&
      (laterSentence.test(hideQuotedText(repeated.template)) || repeated.template.includes("・"));
    const isOptional = groups?.optional !== undefined;
    return isUnclear
      ? undefined
      : {
          scaling,
          rest: repeated,
          isRepeated: header !== undefined,
          isTrailing: false,
          isOptional,
          isPronoun: countedPronoun.test(clause.template.slice(0, index)),
        };
  }
  return undefined;
}

function splitTrailingCount(clause: ClauseTemplate): ScaledClause | undefined {
  const { rest, count, duration } = trailingCount.exec(hideQuotedText(clause.template))?.groups ?? {};
  if (!rest || !count || laterSentence.test(clause.template)) {
    return undefined;
  }
  const start = clause.template.indexOf(count, rest.length);
  const scaling = readPrintedScaling(foldClause(sliceClauseTemplate({ clause, start, end: start + count.length })));
  const base = sliceClauseTemplate({ clause, start: 0, end: rest.length });
  return (
    scaling && {
      scaling,
      rest: duration ? { ...base, template: `${base.template} ${duration}` } : base,
      isRepeated: false,
      isTrailing: true,
      isPronoun: countedPronoun.test(count),
    }
  );
}

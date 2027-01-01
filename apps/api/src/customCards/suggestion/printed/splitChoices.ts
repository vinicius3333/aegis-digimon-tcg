import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Choices = {
  choose: number;
  isOptional: boolean;
  options: ClauseTemplate[];
  all?: ClauseTemplate;
  chooseScaling?: Scaling;
};

const heading =
  /^(you may )?activate # of the (?:following effects|effects below)[.:]?(?: ?(if [^.:・"]+), ?activate all of the (?:following effects|effects below) instead[.:]?)?(?=・)/;

const scaledLead = /^(for (?:each|every) [^.:・"]+?),(?=(?:you may )?activate # of )/;

export function splitChoices(clause: ClauseTemplate): Choices | undefined {
  const { template, values } = clause;
  const [lead, count] = scaledLead.exec(template) ?? [];
  if (lead && count) {
    const choices = splitChoices(sliceClauseTemplate({ clause, start: lead.length }));
    const chooseScaling = readPrintedScaling(foldClause(sliceClauseTemplate({ clause, start: 0, end: count.length })));
    return choices?.choose === 1 && !choices.all && chooseScaling ? { ...choices, chooseScaling } : undefined;
  }
  const start = heading.exec(template);
  const [choose] = values;
  if (!start || typeof choose !== "number") {
    return undefined;
  }
  const marks = [...template.matchAll(/・/g)].map(({ index }) => index);
  const options = marks.map((mark, position) => {
    const option = sliceClauseTemplate({ clause, start: mark + 1, end: marks[position + 1] ?? template.length });
    return { ...option, template: option.template.replace(/\.$/, "") };
  });
  const [printed, isOptional, all] = start;
  const position = printed.indexOf(all ?? "");
  return choose > 0 && choose < options.length
    ? {
        choose,
        isOptional: isOptional !== undefined,
        options,
        ...(all && { all: sliceClauseTemplate({ clause, start: position, end: position + all.length }) }),
      }
    : undefined;
}

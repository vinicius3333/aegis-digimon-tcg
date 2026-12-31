import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Choices = { choose: number; isOptional: boolean; options: ClauseTemplate[]; all?: ClauseTemplate };

const heading =
  /^(you may )?activate # of the (?:following effects|effects below)[.:]?(?: ?(if [^.:・"]+), ?activate all of the (?:following effects|effects below) instead[.:]?)?(?=・)/;

export function splitChoices(clause: ClauseTemplate): Choices | undefined {
  const { template, values } = clause;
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

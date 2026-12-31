import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import { printedDurations } from "#api/customCards/suggestion/printedDurations";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const shared = new RegExp(
  `^(?<first>this digimon gets \\+# dp) and (?<second>gains ?<[^.]*>) ?(?<duration>${Object.keys(printedDurations).join("|")})$`,
);

export function splitSharedDuration({ template, values }: ClauseTemplate): ClauseTemplate[] | undefined {
  const clause = { template: normalizeSentencePart(template), values };
  const { first, second, duration } = shared.exec(clause.template)?.groups ?? {};
  if (!first || !second || !duration) {
    return undefined;
  }
  const { template: gets, values: amounts } = sliceClauseTemplate({ clause, start: 0, end: first.length });
  return [
    { template: `${gets} ${duration}`, values: amounts },
    { template: `this digimon ${second} ${duration}`, values: values.slice(amounts.length) },
  ];
}

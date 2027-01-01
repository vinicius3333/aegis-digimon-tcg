import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

const holder = "you have|your opponent has|they have|there are";
const limit = "# or (?:more|fewer|less)";
const full = new RegExp(`\\bif (${holder}) ${limit} (?!or |and )([a-z' ]+),`);
const shortened = new RegExp(`\\bif (${holder}) ${limit}(?=,)`);

export function restateRepeatedCount(clause: ClauseTemplate): ClauseTemplate {
  const { template } = clause;
  const [named = "", first, counted] = full.exec(template) ?? [];
  const start = template.indexOf(named) + named.length;
  const repeated = shortened.exec(template.slice(start));
  const second = repeated?.[1];
  if (
    !counted ||
    !repeated ||
    isRival(first) !== isRival(second) ||
    (first === "there are") !== (second === "there are")
  ) {
    return clause;
  }
  const end = start + repeated.index + repeated[0].length;
  return { ...clause, template: `${template.slice(0, end)} ${counted}${template.slice(end)}` };
}

function isRival(printed: string | undefined): boolean {
  return printed === "your opponent has" || printed === "they have";
}

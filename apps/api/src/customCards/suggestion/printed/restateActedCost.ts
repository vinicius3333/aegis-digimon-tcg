import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

const baseVerbs: Readonly<Record<string, string>> = {
  digivolving: "digivolve",
  linking: "link",
  playing: "play",
};
const actedCost = new RegExp(`^by (${Object.keys(baseVerbs).join("|")})(?: (it|that digimon|this digimon))?(?= )`);

export function restateActedCost({ template, values }: ClauseTemplate): ClauseTemplate | undefined {
  const [lead, verb = "", subject] = actedCost.exec(template) ?? [];
  const action = baseVerbs[verb];
  return lead && action
    ? { template: `${subject ? `${subject} may ${action}` : action}${template.slice(lead.length)}`, values }
    : undefined;
}

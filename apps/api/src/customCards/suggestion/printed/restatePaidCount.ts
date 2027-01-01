import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

type Params = { lead: ClauseTemplate; rest: ClauseTemplate };

const participles: Readonly<Record<string, string>> = {
  placing: "placed",
  returning: "returned",
  suspending: "suspended",
  trashing: "trashed",
};
const countedLead = new RegExp(`^by (${Object.keys(participles).join("|")}) up to #`);

export function restatePaidCount({ lead, rest }: Params): ClauseTemplate {
  const participle = participles[countedLead.exec(lead.template)?.[1] ?? ""];
  const paid = new RegExp(
    `\\bfor (?:each|every) (?:(?:card|one)(?: ${participle}(?: by this effect)?)?|(?:card|digimon|tamer) this effect ${participle}|${participle} card)(?=,|\\.|$)`,
    "g",
  );
  return participle ? { ...rest, template: rest.template.replace(paid, "for each paid card") } : rest;
}

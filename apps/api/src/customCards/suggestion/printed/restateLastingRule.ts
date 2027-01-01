import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { restateEffectGuard } from "#api/customCards/suggestion/printed/restateEffectGuard";

const restatements: readonly (readonly [RegExp, string])[] = [
  [/^none of (your opponent's|their|your) (\{cards\}) can /, "all of $1 $2 can't "],
  [/^none of (your opponent's|their|your) (\{cards\}) are /, "all of $1 $2 aren't "],
  [/^(your opponent's|their|your|all) (\{cards\}) don't unsuspend\b/, "$1 $2 can't unsuspend"],
  [/^(this digimon|it)'s dp can't be reduced\b/, "$1 can't have its dp reduced"],
  [/^your other (\{cards\}) all /, "all of your other $1 "],
  [
    /^(?:all of )?(your opponent's|their) (\{cards\})(?:'s|')? (\[[a-z ]+\]) effects (?:don't|can't) activate\b/,
    "all of $1 $2 can't activate $3 effects",
  ],
  [/ can attack (?:the turn (?:it|they) (?:comes? into play|(?:is|was|are|were) played))$/, " gains <rush>"],
  [/ can attack this turn$/, " gains <rush> for the turn"],
  [
    /^cards can't be added to security stacks by (?:your opponent's|their) effects\b/,
    "your opponent can't add cards to security stacks",
  ],
];

const others = /^other than this digimon,(?:all|(no)) (?=\{cards\} )/;

export function restateLastingRule(clause: FoldedClause): FoldedClause | undefined {
  const [lead, isNone] = others.exec(clause.text) ?? [];
  const [filter] = clause.filters;
  if (lead && filter) {
    const rest = clause.text.slice(lead.length);
    return {
      ...clause,
      text: `all ${isNone ? rest.replace(/^\{cards\} can /, "{cards} can't ") : rest}`,
      filters: [{ ...filter, excludeSelf: true }],
    };
  }
  const text = restatements.reduce((wording, [printed, restated]) => wording.replace(printed, restated), clause.text);
  return text === clause.text ? restateEffectGuard(clause) : { ...clause, text };
}

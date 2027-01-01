import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import type { LimitChange } from "#api/customCards/suggestion/printed/LimitChange";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type AdjustedClause = { base: ClauseTemplate; condition?: ClauseTemplate; change: LimitChange };

const limitWord =
  "(?:maximum|max|choosable|this effect (?:may|can)|this effect's (?:[a-z]+ )*cost|this effect's dp reduction|further reduce (?:it|the cost)|(?:choose|select|play|place) with this effect|trashed by this effect|this effect trashes|the number of (?:digimon|tamers) (?:deleted|returned|suspended))";
const limitSentence = new RegExp(
  `\\.(?=(?:for (?:each|every)|if|add|remove|(?:further )?reduce|increase)\\b[^.]*\\b${limitWord}\\b[^.]*\\.?$)`,
);
const conditionalLead = /^if\b[^,]+(?=,)/;
const unstatedPayment = /\b(?:play|use) #[^.]* from your (?:hand|trash)(?: or (?:hand|trash))?$/;
const reducedPayment = /\breduce this effect's (?:paid |play |use )*cost\b/;
const limitName = String.raw`(?<limit>(?:this|the) (?:[a-z{}'-]+ )*?(?:maximum|max|choosable)(?: [a-z{}'-]+)*|the (?:level|dp|play cost) (?:this effect (?:may|can)|of the \{cards\} you can) [a-z ]+)`;
const countName =
  "(?<count>the (?:maximum )?number (?:of (?:cards|\\{cards\\}) )?(?:this effect (?:may|can)|you) (?:play|place|choose|delete|select|suspend|return|trash)(?: with this effect)?)";
const paidCost = "(?<paid>this effect's (?:paid |play |digivolution |use )*cost)";
const changes = [
  new RegExp(String.raw`^(?<sign>add|remove|reduce) \+?(?<amount>#)(?: dp)? (?:to|from) ${limitName}$`),
  new RegExp(`^(?<sign>add|remove) (?<amount>#) (?:to|from) ${countName}$`),
  /^(?<sign>add) (?<amount>#) to (?<count>the number of cards (?:trashed by this effect|this effect trashes))$/,
  new RegExp(String.raw`^(?<sign>reduce|increase) (?:${limitName}|${paidCost}) by (?<amount>#)$`),
  /^further (?<sign>reduce) (?<paid>it|the cost) by (?<amount>#)$/,
  /^(?<sign>reduce) (?<count>the number of \{cards\} (?:deleted|returned|suspended)) by (?<amount>#)$/,
  /^(?<sign>add) (?<amount>#) to (?<power>this effect's dp reduction)$/,
];
const trailingCount = /^(?<rest>[^,]+?) (?<count>for (?:each|every) .+)$/;
const attributes: readonly (readonly [RegExp, LimitChange["attribute"]])[] = [
  [/\blevels?\b/, "level"],
  [/\bdp\b/, "dp"],
  [/\bcost\b/, "playCost"],
];

export function splitLimitChange(clause: ClauseTemplate): AdjustedClause | undefined {
  const end = limitSentence.exec(hideQuotedText(clause.template))?.index;
  if (!end) {
    return undefined;
  }
  const sentence = sliceClauseTemplate({ clause, start: end + 1 });
  const base = statePayment({ base: sliceClauseTemplate({ clause, start: 0, end }), sentence });
  if (base.template.includes("・")) {
    return undefined;
  }
  const [lead] = conditionalLead.exec(sentence.template) ?? [];
  if (lead) {
    const change = readChange(foldClause(sliceClauseTemplate({ clause: sentence, start: lead.length + 1 })));
    return change && { base, condition: sliceClauseTemplate({ clause: sentence, start: 0, end: lead.length }), change };
  }
  const printed = foldClause(sentence);
  const folded =
    matchFoldedClause({ clause: printed, pattern: /^(?<count>for [^,]+),(?<rest>.+)$/ }) ??
    matchFoldedClause({ clause: printed, pattern: trailingCount });
  const change = folded?.rest && readChange(folded.rest);
  const scaling = folded?.count && readPrintedScaling(folded.count);
  return change && scaling && { base, change: { ...change, scaling } };
}

function statePayment({ base, sentence }: Record<"base" | "sentence", ClauseTemplate>): ClauseTemplate {
  return unstatedPayment.test(base.template) && reducedPayment.test(sentence.template)
    ? { ...base, template: `${base.template} for the cost` }
    : base;
}

function readChange(clause: FoldedClause): LimitChange | undefined {
  for (const pattern of changes) {
    const printed = matchFoldedClause({ clause, pattern });
    const amount = getPrintedCount(printed?.amount);
    const { limit, paid, count, power } = printed ?? {};
    const named = attributes.filter(([name]) => name.test(limit?.text ?? "")).map(([, attribute]) => attribute);
    const [attribute, other] = getStatedAttribute({ paid, count, power }) ?? named;
    if (!printed || amount === undefined || !attribute || other || (!count && /\bnumber\b/.test(clause.text))) {
      continue;
    }
    const isLess = printed.sign?.text === "remove" || printed.sign?.text === "reduce";
    return { attribute, amount: isLess ? -amount : amount };
  }
  return undefined;
}

function getStatedAttribute({
  paid,
  count,
  power,
}: Partial<Record<"paid" | "count" | "power", FoldedClause>>): [LimitChange["attribute"]] | undefined {
  if (paid) {
    return ["paidCost"];
  }
  if (power) {
    return ["dpChange"];
  }
  return count && ["count"];
}

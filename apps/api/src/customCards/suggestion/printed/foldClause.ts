import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseTemplate, ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { readCardPhrases } from "#api/customCards/suggestion/readCardPhrases";

type Span = { start: number; end: number; firstSlot: number; slotCount: number; filter: Filter };

const names = /\[\*\](?:(?:,or|,|\/|or)\[\*\])*/g;
const otherUse = /^s? ?(?:token|trait|in (?:its|their|one|any) (?!digivolution cards|order\b))/;
const slot = /#|\[\*\]/g;
const spacing: readonly (readonly [RegExp, string])[] = [
  [/\{cards\} ?cards?(?![\w-])/g, "{cards}"],
  [/ ?(<[^<>]*>|\[[^[\]]*\]|\{cards\}) ?/g, " $1 "],
  [/ {2,}/g, " "],
  [/ (?=[,.:]|'s\b)/g, ""],
  [/(?<=[,.:]) /g, ""],
];

export function foldClause(clause: ClauseTemplate): FoldedClause {
  const values: ClauseValue[] = [];
  let text = "";
  let end = 0;
  let nextSlot = 0;
  const spans = readSpans(clause);
  for (const span of spans) {
    text += `${clause.template.slice(end, span.start)}{cards}`;
    values.push(...clause.values.slice(nextSlot, span.firstSlot));
    end = span.end;
    nextSlot = span.firstSlot + span.slotCount;
  }
  const template = normalizeSentencePart(text + clause.template.slice(end));
  return {
    text: spacing.reduce((folded, [pattern, spaced]) => folded.replace(pattern, spaced), template).trim(),
    values: [...values, ...clause.values.slice(nextSlot)],
    filters: spans.map(({ filter }) => filter),
  };
}

function readSpans(clause: ClauseTemplate): Span[] {
  const phrases = readCardPhrases(clause).map(({ predicates, ...phrase }) => ({
    ...phrase,
    filter: JSON.parse(predicates) as Filter,
  }));
  const named = [...clause.template.matchAll(names)]
    .map(({ 0: text, index: start }): Span => {
      const firstSlot = countSlots(clause.template.slice(0, start));
      const slotCount = countSlots(text);
      const tokens = clause.values.slice(firstSlot, firstSlot + slotCount).map(String);
      const end = start + text.length;
      const isPlural = /^s(?![\w-])/.test(clause.template.slice(end));
      return {
        start,
        end: isPlural ? end + 1 : end,
        firstSlot,
        slotCount,
        filter: { nameOrTrait: [{ tokens, match: "nameExact" }] },
      };
    })
    .filter(
      ({ start, end }) =>
        !otherUse.test(clause.template.slice(end)) &&
        phrases.every((phrase) => phrase.end <= start || phrase.start >= end),
    );
  return [...phrases, ...named].sort((first, second) => first.start - second.start);
}

function countSlots(text: string): number {
  return text.match(slot)?.length ?? 0;
}

import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { splitRevealBlock } from "#api/customCards/suggestion/splitRevealBlock";

type Exchange = { condition: ClauseTemplate; replaced: ClauseTemplate };
type Replacement = Exchange & { usual: ClauseTemplate; before?: ClauseTemplate };

const replacement = /^(?<usual>(?!(?:by|if|when|while)\b)[^.・"]+)(?:\.|(?<=>))(?<exchange>if(?: |(?=\[))[^・"]+)$/;
const exchange =
  /^(?<condition>if(?: |(?=\[))[^.,・"]+),(?<early>instead,? )?(?<replaced>[^.・"]+?)(?<late> instead)?\.?$/;
const earlier = /^(?!(?:by|if|when|while|for)\b)[^.・"]+?(?:\.|(?<=>))then(?:,? |,|(?=<))/;

export function splitInstead(clause: ClauseTemplate): Replacement | undefined {
  const [lead] = earlier.exec(clause.template) ?? [];
  const later = lead ? splitUsual(sliceClauseTemplate({ clause, start: lead.length })) : undefined;
  return lead && later
    ? { ...later, before: sliceClauseTemplate({ clause, start: 0, end: lead.search(/\.?then[, ]*$/) }) }
    : splitUsual(clause);
}

function splitUsual(clause: ClauseTemplate): Replacement | undefined {
  const reveal = splitRevealBlock(clause);
  if (reveal?.rest) {
    const exchanged = splitExchange(reveal.rest);
    return exchanged && { ...exchanged, usual: reveal.block };
  }
  const { usual, exchange: tail } = replacement.exec(clause.template)?.groups ?? {};
  const exchanged = tail && splitExchange(sliceClauseTemplate({ clause, start: clause.template.length - tail.length }));
  return usual && exchanged
    ? { ...exchanged, usual: sliceClauseTemplate({ clause, start: 0, end: usual.length }) }
    : undefined;
}

function splitExchange(clause: ClauseTemplate): Exchange | undefined {
  const { condition, early, replaced, late } = exchange.exec(clause.template)?.groups ?? {};
  if (!condition || !replaced || Boolean(early) === Boolean(late)) {
    return undefined;
  }
  const next = condition.length + 1 + (early?.length ?? 0);
  return {
    condition: sliceClauseTemplate({ clause, start: 0, end: condition.length }),
    replaced: sliceClauseTemplate({ clause, start: next, end: next + replaced.length }),
  };
}

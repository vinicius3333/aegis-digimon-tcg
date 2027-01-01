import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { effectReference } from "#api/customCards/suggestion/effectReference";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { laterCondition } from "#api/customCards/suggestion/printed/laterCondition";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

type Params = ClauseTemplate & { isConditional?: boolean };

const connector = new RegExp(`(?:[.,]|(?<=>)|(?<=_) ?)then(?:,| |(?=<))|${laterCondition}`, "g");
const boundToOnePart = new RegExp(`・|${effectReference}`);
const leadingCondition = /^(?:when|whenever|while|for(?! (?:the turn|each|every)\b)|during)\b/;
const conditionalSentence = /(?:^|\.|then[, ])if\b[^.]*$/;

export function splitClauseChain({ isConditional = false, ...clause }: Params): ClauseTemplate[] | undefined {
  const visible = hideQuotedText(clause.template);
  const staysInSentence = ({ 0: text, index }: RegExpExecArray) =>
    text.startsWith(",") && conditionalSentence.test(`${isConditional ? "if " : ""}${visible.slice(0, index)}`);
  const links = [...visible.matchAll(connector)].filter((link) => !staysInSentence(link));
  if (links.length === 0 || links.length >= suggestionLimits.chainPartsMax || boundToOnePart.test(visible)) {
    return undefined;
  }
  const parts = [...links, undefined].map((link, position) => {
    const last = links[position - 1];
    return sliceClauseTemplate({ clause, start: last ? last.index + last[0].length : 0, end: link?.index });
  });
  return parts.slice(0, -1).some(({ template }) => leadingCondition.test(template)) ? undefined : parts;
}

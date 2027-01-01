import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { revealBlock } from "#api/customCards/suggestion/revealBlock";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Split = { block: ClauseTemplate; rest: ClauseTemplate | undefined };

const block = new RegExp(
  String.raw`^(?:(?:you may |for (?:each|every) [^"・.,]*,|your opponent )?(?:reveals?|look at) [^"・]*?(?:[.,]|\band )(?:(?:otherwise|then),? ?)?${revealBlock.ends}|(?:you may )?search your security stack[^"・]*?[.>]${revealBlock.shuffled})(?=\.|$)`,
);

export function splitRevealBlock(clause: ClauseTemplate): Split | undefined {
  const [printed] = block.exec(clause.template) ?? [];
  if (printed === undefined) {
    return undefined;
  }
  const tail = /^\.(?:then,? ?)?/.exec(clause.template.slice(printed.length))?.[0] ?? "";
  const start = printed.length + tail.length;
  const hasRest = start < clause.template.length;
  return {
    block: sliceClauseTemplate({ clause, start: 0, end: printed.length }),
    rest: hasRest ? sliceClauseTemplate({ clause, start }) : undefined,
  };
}

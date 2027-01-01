import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { revealBlock } from "#api/customCards/suggestion/revealBlock";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const counted = String.raw`[^."・]*\bfor (?:each|every)(?: |(?=\[))[^.,"・]+ among (?:them|the revealed cards)\b[^."・]*`;
const compared = String.raw`if all (?:of )?(?:them|the revealed cards) are [^."・]+`;
const block = new RegExp(
  String.raw`^(?<opening>(?:reveal|your opponent reveals) the top [^."・]{1,60}\bdeck)\.(?<middle>${counted}|${compared})\.(?<end>${revealBlock.ends})(?:\.(?:then,? ?)?(?<rest>.+))?$`,
  "d",
);

export function splitRevealMiddle(clause: ClauseTemplate): ClauseTemplate[] | undefined {
  const { opening, middle, end, rest } = block.exec(clause.template)?.indices?.groups ?? {};
  if (!opening || !middle || !end) {
    return undefined;
  }
  const slice = ([start, stop]: [number, number]) => sliceClauseTemplate({ clause, start, end: stop });
  const [revealed, returned, used] = [opening, end, middle].map(slice) as [
    ClauseTemplate,
    ClauseTemplate,
    ClauseTemplate,
  ];
  return [
    {
      template: `${revealed.template}.${returned.template}`,
      values: [...revealed.values, ...returned.values],
    },
    { ...used, template: used.template.replace(/\b(among|all|all of) them\b/, "$1 the revealed cards") },
    ...(rest ? [slice(rest)] : []),
  ];
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type RepeatedAction = Extract<Action, { kind: "RepeatPerCount" }>;
export type Repeat = {
  count: Pick<RepeatedAction, "times" | "countSource" | "countScaling">;
  startsOnce: boolean;
  base: ClauseTemplate;
};

const effect = "activate the (?:effect below|following effect)";
const heading = new RegExp(
  `^(?:${effect} (?<times>twice|# times)|(?<each>for (?:each|every #) [^.:・"]+), ?${effect}|${effect}[.:] ?(?<again>for (?:each|every #) [^.:・"]+), ?activate it again)[.:]? ?[・-] ?`,
);

export function splitRepeat(clause: ClauseTemplate): Repeat | undefined {
  const { template, values } = clause;
  const { 0: text = "", groups } = heading.exec(template) ?? {};
  if (!groups || template.includes("・", text.length)) {
    return undefined;
  }
  const { times, each, again } = groups;
  const base = sliceClauseTemplate({ clause, start: text.length });
  if (times) {
    const count = times === "twice" ? 2 : Number(values[0]);
    return { count: { times: count }, startsOnce: false, base };
  }
  const lead = each ?? again ?? "";
  const start = text.indexOf(lead);
  const countScaling = readPrintedScaling(foldClause(sliceClauseTemplate({ clause, start, end: start + lead.length })));
  return countScaling && { count: { countSource: "youHave", countScaling }, startsOnce: again !== undefined, base };
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const mute = new RegExp(
  `^(?:all of |none of )?your opponent's \\[security\\] effects(?: on (?<cards>\\{cards\\}))? (?:don't|can't|can) activate(?: (?<duration>${printedPatterns.duration}))?$`,
);

export function readSecurityMute({ clause, isContinuous }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: mute });
  const duration = printed && readPrintedDuration({ clause: printed.duration, isContinuous });
  const isNegative = clause.text.startsWith("none of ") === / can activate/.test(clause.text);
  if (
    !duration ||
    !isNegative ||
    (printed.cards && JSON.stringify(printed.cards.filters[0]) !== '{"kind":["Option"]}')
  ) {
    return undefined;
  }
  return {
    kind: "DisableSecurityEffect",
    target: selfTarget,
    sourceKind: printed.cards ? "option" : "any",
    scope: "seat",
    duration,
  };
}

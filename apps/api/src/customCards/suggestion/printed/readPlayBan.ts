import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";

type PlayFilter = Extract<Action, { kind: "RestrictPlay" }>["filter"];

const banned = new RegExp(
  `^(?:(?<all>players)|your opponent|they|(?<effects>(?:your opponent's|their) effects)) can't play(?<move> or move)? (?:any )?(?<cards>\\{cards\\})(?<trash> from trash)?(?<byEffect> by effects)?(?: (?<duration>${printedPatterns.duration}))?$`,
);

export function readPlayBan({ clause, isContinuous }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: banned });
  const duration = printed && readPrintedDuration({ clause: printed.duration, isContinuous });
  const filter = readBannedCards(printed?.cards?.filters[0]);
  if (!printed || !duration || !filter) {
    return undefined;
  }
  return {
    kind: "RestrictPlay",
    seat: printed.all ? "any" : "opponent",
    filter: { ...filter, ...(printed.trash && { zone: "trash" }) },
    mode: printed.move ? "playOrMove" : "play",
    ...((printed.effects ?? printed.byEffect) && { byEffectOnly: true }),
    duration,
  };
}

function readBannedCards({ kind, dp, ...others }: Filter = {}): PlayFilter | undefined {
  const isField = kind?.every((known) => known === "Digimon" || known === "Tamer");
  const most = dp && "value" in dp && dp.op === "lte" ? dp.value : undefined;
  return isField && Object.keys(others).length === 0 && (!dp || typeof most === "number")
    ? { kind, ...(most !== undefined && { dpAtMost: most }) }
    : undefined;
}

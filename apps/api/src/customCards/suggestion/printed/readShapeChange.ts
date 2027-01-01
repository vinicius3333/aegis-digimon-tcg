import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const { target: changed, duration: lasting } = printedPatterns;
const change = new RegExp(
  `^(?<choice>you may )?change (?<target>${changed}) into an? (?<shape>\\{cards\\}) and an original name of (?<name>\\{cards\\}) (?<duration>${lasting})$`,
);

const recolor = new RegExp(
  `^(?<choice>you may )?change (?<target>${changed}) into a color other than (?<color>red|blue|yellow|green|black|purple|white) (?<duration>${lasting})$`,
);

export function readShapeChange({ clause, subject }: PrintedPartParams): Action | undefined {
  return readFullChange({ clause, subject }) ?? readColorChange({ clause, subject });
}

function readColorChange({ clause, subject }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: recolor });
  const target = readPrintedTarget({ clause: printed?.target, subject });
  const duration = readPrintedDuration({ clause: printed?.duration });
  return target && duration && printed?.color
    ? {
        kind: "GrantStatic",
        target,
        grant: { color: `otherThan${getColor(printed.color.text)}` },
        duration,
        ...(printed.choice && { optional: true }),
      }
    : undefined;
}

function readFullChange({ clause, subject }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: change });
  const target = readPrintedTarget({ clause: printed?.target, subject });
  const duration = readPrintedDuration({ clause: printed?.duration });
  const { kind, colors, dp, ...others } = printed?.shape?.filters[0] ?? {};
  const [color, secondColor] = colors ?? [];
  const isPlain = kind?.join() === "Digimon" && dp?.op === "eq" && Object.keys(others).length === 0;
  const [named] = printed?.name?.filters ?? [];
  const [[originalName] = []] =
    named && isNameOnlyFilter(named) ? (named.nameOrTrait ?? []).map(({ tokens }) => tokens) : [];
  return target && duration && isPlain && typeof dp.value === "number" && color && !secondColor && originalName
    ? {
        kind: "GrantStatic",
        target,
        grant: { dp: dp.value, color: color.toLowerCase(), originalName },
        duration,
        ...(printed?.choice && { optional: true }),
      }
    : undefined;
}

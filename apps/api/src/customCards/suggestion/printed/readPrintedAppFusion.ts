import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const fused = new RegExp(
  `^(?:(?<target>${printedPatterns.target}) (?:may|can) app fuse|you (?:may|can) app fuse (?<chosen>${printedPatterns.target})) into (?:an? |(?<amount>#) )?(?<into>\\{cards\\}) from (?<source>hand|trash)$`,
);

export function readPrintedAppFusion({ clause, subject }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: fused });
  const source = readPrintedTarget({ clause: printed?.target ?? printed?.chosen, subject });
  const [into] = printed?.into?.filters ?? [];
  const [amount = 1] = printed?.amount?.values ?? [];
  return source?.count === 1 && amount === 1 && into
    ? {
        kind: "AppFuse",
        source,
        into: { ...into, controllerDefault: "mine" },
        from: getPrintedZones(printed?.source?.text),
        optional: true,
      }
    : undefined;
}

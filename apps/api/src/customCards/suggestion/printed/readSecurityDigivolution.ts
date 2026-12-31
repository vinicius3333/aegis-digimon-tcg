import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const searched =
  /^search your security stack\.(?<target>this digimon|# of your \{cards\}) may digivolve into (?:an? |# )?(?<into>\{cards\}) among (?:them|it) (?:without paying the cost|with the cost reduced by (?<reduction>#))\.?(?:then,)?shuffle your security stack$/;

export function readSecurityDigivolution(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: searched });
  const target = readPrintedTarget({ clause: printed?.target });
  const [into] = printed?.into?.filters ?? [];
  const reduceCost = getPrintedCount(printed?.reduction);
  if (target?.count !== 1 || !into || (into.kind && into.kind.join() !== "Digimon")) {
    return undefined;
  }
  return [
    {
      kind: "Search",
      controller: "mine",
      filter: { zone: "security", controller: "mine" },
      count: "all",
      searchZone: "security",
      to: "revealed",
    },
    {
      kind: "Digivolve",
      target,
      into: { ...into, controllerDefault: "mine" },
      from: ["security"],
      faceDownSecurityOk: true,
      amongPreviousSearch: true,
      payCost: reduceCost !== undefined,
      ...(reduceCost !== undefined && { reduceCost }),
      optional: true,
    },
    { kind: "SecurityManipulation", op: "shuffle", controller: "mine" },
  ];
}

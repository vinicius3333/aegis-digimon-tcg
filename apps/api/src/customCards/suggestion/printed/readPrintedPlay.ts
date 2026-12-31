import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const played =
  /^(?<choice>you may )?(?<verb>play|use) (?<cards>(?<upTo>up to )?# \{cards\}) from (?:(?<source>hand or trash|trash or hand|hand|trash)|(?<stack>(?:this digimon's|its) digivolution cards)|under (?:(?:one|#) of )?your (?<host>\{cards\})) (?:without paying the cost|with the cost reduced by (?<reduction>#))$/;

export function readPrintedPlay(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: played });
  const [filter] = printed?.cards?.filters ?? [];
  const count = getPrintedCount(printed?.cards);
  if (!printed || !filter || count === undefined) {
    return undefined;
  }
  const { choice, verb, upTo, source, stack, host, reduction } = printed;
  if (host && JSON.stringify(host.filters[0]) !== JSON.stringify({ kind: ["Tamer"] })) {
    return undefined;
  }
  const from = getSources({ stack, host, source });
  const reduceCostBy = getPrintedCount(reduction);
  const terms = {
    from,
    payCost: reduction !== undefined,
    ...(reduceCostBy !== undefined && { reduceCostBy }),
    ...(choice && { optional: true }),
  };
  if (verb?.text === "use") {
    const isOption = !filter.kind || filter.kind.join() === "Option";
    return isOption && !stack && !host && !upTo && count === 1
      ? { kind: "UseOptionWithoutCost", filter: { ...filter, controller: "mine", kind: ["Option"] }, ...terms }
      : undefined;
  }
  return isFieldFilter(filter) || !filter.kind
    ? {
        kind: "PlayWithoutCost",
        target: { filter: { ...filter, controller: "mine" }, count, ...(upTo && { upTo: true }) },
        ...(stack && { fromOwnDigivolutionStack: true }),
        ...terms,
      }
    : undefined;
}

type SourceParams = Record<"stack" | "host" | "source", FoldedClause | undefined>;

function getSources({ stack, host, source }: SourceParams): ZoneRef[] {
  if (stack) {
    return ["digivolutionCards"];
  }
  return host ? ["underTamers"] : getPrintedZones(source?.text);
}

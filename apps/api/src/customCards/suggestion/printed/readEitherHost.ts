import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedHost } from "#api/customCards/suggestion/printed/readPrintedHost";

const either =
  /^(?<digimon>as (?:any|one|#) of your \{cards\}'s bottom digivolution cards?),? ?or (?<tamer>face down under (?:any|one|#) of your \{cards\})$/;

export function readEitherHost(
  clause: FoldedClause | undefined,
): Pick<Cost, "host" | "faceDownUnderTamer"> | undefined {
  const printed = clause && matchFoldedClause({ clause, pattern: either });
  const digimon = readPrintedHost(printed?.digimon)?.underFilter;
  const tamer = readPrintedHost(printed?.tamer)?.underFilter;
  return digimon?.kind?.join() === "Digimon" && tamer?.kind?.join() === "Tamer"
    ? { host: { filter: digimon, orFilters: [tamer], count: 1 }, faceDownUnderTamer: true }
    : undefined;
}

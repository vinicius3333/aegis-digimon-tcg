import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";

const stackNames =
  /^this digimon (?:has|gains|is also treated as having) all (?:of )?the names of (?:all )?(?:the )?level # and lower (?:cards|\{cards\}) in its digivolution cards$/;

export function readNameTreatment(clause: FoldedClause): Action | undefined {
  const levelMax = stackNames.test(clause.text) ? getPrintedCount(clause) : undefined;
  return levelMax === undefined ? undefined : { kind: "DynamicDigivolutionNames", levelMax };
}

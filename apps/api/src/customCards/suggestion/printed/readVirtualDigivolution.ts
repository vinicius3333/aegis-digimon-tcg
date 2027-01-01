import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";

const treated =
  /^(?<choice>you may )?digivolve (?<start>(?:it|that tamer) )(?<into>into this card) as if (?:that card|that tamer|the tamer|it) (?:is|were|was) (?:an? |# )?(?<base>\{cards\})(?<end> for (?:a|the) (?:digivolution )?cost(?: of #)?)$/;

export function readVirtualDigivolution({ clause, ...context }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: treated });
  const { kind, levels, colors, ...others } = printed?.base?.filters[0] ?? {};
  const [level, ...otherLevels] = levels ?? [];
  const isLook = kind?.join() === "Digimon" && Object.keys(others).length === 0 && otherLevels.length === 0;
  if (!printed || !isLook || level === undefined || !colors || !context.subject?.fromSelectionRef) {
    return undefined;
  }
  const subject = { text: "it may digivolve ", values: [], filters: [] };
  const action = readPrintedDigivolution({
    ...context,
    clause: joinFoldedClauses([subject, printed.into, printed.end]),
  });
  if (action?.kind !== "Digivolve") {
    return undefined;
  }
  const { optional, ...forced } = action;
  return [{ ...forced, ...(printed.choice && { optional }), virtualBase: { level, colors } } as Action];
}

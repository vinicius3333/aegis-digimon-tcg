import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";

const locked =
  /^all of (?:your opponent's|their) (?<cards>\{cards\}) can't suspend until (?:your opponent's|their) turn ends,other than (?:their )?(?<spared>\{cards\})$/;
const anyDigimon = '{"kind":["Digimon"]}';

export function readSuspendLock({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const { cards, spared } = matchFoldedClause({ clause, pattern: locked }) ?? {};
  const { superlative, ...others } = spared?.filters[0] ?? {};
  const isKnown = superlative === "highestPlayCost" && JSON.stringify(others) === anyDigimon;
  return subject?.isSelf && isKnown && JSON.stringify(cards?.filters[0]) === anyDigimon
    ? [{ kind: "ArmSuspendRestriction", duration: "untilOpponentTurnEnd" }]
    : undefined;
}

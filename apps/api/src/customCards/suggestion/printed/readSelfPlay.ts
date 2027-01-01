import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { clause: FoldedClause; cardPlace: CardPlace | undefined; isInSecurity?: boolean };

const sources: Readonly<Partial<Record<CardPlace, ZoneRef>>> = {
  [CardPlace.HAND.value]: "hand",
  [CardPlace.TRASH.value]: "trash",
  [CardPlace.RESOLVING.value]: "security",
};
const played =
  /^(?<choice>you may )?play this card(?: from (?:your )?(?<zone>hand|trash))?(?<breeding> (?:to|in) (?:your|the) (?:empty )?breeding area)?(?<suspended> suspended)? (?:(?<unfought>without battling and )?without paying the cost|with the cost reduced by (?<reduction>#))(?<silent> without \[on play\] effects)?$/;

export function readSelfPlay({ clause, cardPlace, isInSecurity }: Params): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: played });
  if (!printed) {
    return undefined;
  }
  const { choice, zone, breeding, suspended, unfought, reduction, silent } = printed;
  const isPlain = !zone && !breeding && !suspended && !unfought && !reduction && !silent;
  if (isInSecurity) {
    return isPlain
      ? { kind: "PlayWithoutCost", target: selfTarget, payCost: false, ...(choice && { optional: true }) }
      : undefined;
  }
  const reduceCostBy = getPrintedCount(reduction);
  const from = cardPlace && sources[cardPlace];
  const isOther = (from === "security") !== (unfought !== undefined) || (unfought && breeding);
  if (!from || isOther || (zone && zone.text !== from) || (reduction && !reduceCostBy)) {
    return undefined;
  }
  return {
    kind: "PlayWithoutCost",
    target: selfTarget,
    from: [from],
    payCost: reduceCostBy !== undefined,
    ...(reduceCostBy !== undefined && { reduceCostBy }),
    ...(unfought && { withoutBattle: true }),
    ...(breeding && { breeding: true }),
    ...(suspended && { suspended: true }),
    ...(silent && { suppressOnPlayEffects: true }),
    ...(choice && { optional: true }),
  };
}

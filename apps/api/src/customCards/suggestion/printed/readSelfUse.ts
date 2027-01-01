import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Params = { clause: FoldedClause; cardPlace: CardPlace | undefined };

const sources: Readonly<Partial<Record<CardPlace, ZoneRef[]>>> = {
  [CardPlace.TRASH.value]: ["trash"],
  [CardPlace.RESOLVING.value]: ["trash", "security"],
};
const used =
  /^(?<choice>you may )?use this card(?: from trash)? (?:without paying the cost|with the cost reduced by (?<reduction>#))$/;

export function readSelfUse({ clause, cardPlace }: Params): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: used });
  const from = cardPlace && sources[cardPlace];
  const reduceCostBy = getPrintedCount(printed?.reduction);
  if (!printed || !from || (printed.reduction && !reduceCostBy)) {
    return undefined;
  }
  return {
    kind: "UseOptionWithoutCost",
    filter: { isSelfRef: true },
    target: { filter: { isSelfRef: true }, count: 1 },
    from,
    payCost: reduceCostBy !== undefined,
    ...(reduceCostBy !== undefined && { reduceCostBy }),
    ...(printed.choice && { optional: true }),
  };
}

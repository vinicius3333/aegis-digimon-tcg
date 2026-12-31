import type { Controller } from "@aegis/shared/effects/ir/filters/zones";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const each = "for (?:each|every (?<per>#))(?: of)?";
const board = new RegExp(
  String.raw`^${each} (?<owner>your opponent's |your )?(?<cards>\{cards\})(?<holder> you have| your opponent has)?$`,
);
const stack = new RegExp(
  `^${each} (?:(?:this digimon's|its) digivolution cards|cards? in this digimon's digivolution cards|digivolution cards? this digimon has)$`,
);
const security = new RegExp(
  `^${each} (?:(?<owner>your opponent's|your) security cards|(?:security )?cards? in (?<holder>your opponent's|your) security stack)$`,
);
const loose = new RegExp(
  `^${each} cards? (?:from (?<own>hand|trash)|in (?:your opponent's|their) (?<rival>hand|trash))$`,
);
const colors = new RegExp(
  String.raw`^${each} (?:color (?<owner>your opponent's |their |your )(?<cards>\{cards\}) (?:has|have)|color of (?<holder>your opponent's |their |your )(?<held>\{cards\})|(?:of )?(?<seat>your opponent's |their |your )(?<named>\{cards\})'s? colors?)$`,
);

export function readPrintedScaling(clause: FoldedClause): Scaling | undefined {
  const counted = matchFoldedClause({ clause, pattern: board });
  if (counted) {
    const [filter] = counted.cards?.filters ?? [];
    const controller = getController(counted.owner?.text ?? counted.holder?.text);
    return filter && isFieldFilter(filter)
      ? { per: getPrintedCount(counted.per) ?? 1, filter: { ...filter, controller }, unit: "cards" }
      : undefined;
  }
  const stacked = matchFoldedClause({ clause, pattern: stack });
  if (stacked) {
    return { per: getPrintedCount(stacked.per) ?? 1, filter: { controllerDefault: "mine" }, unit: "digivolutionCards" };
  }
  const secured = matchFoldedClause({ clause, pattern: security });
  if (secured) {
    const controller = getController(secured.owner?.text ?? secured.holder?.text);
    return { per: getPrintedCount(secured.per) ?? 1, filter: { controller }, unit: "security" };
  }
  const colored = matchFoldedClause({ clause, pattern: colors });
  if (colored) {
    const [filter] = (colored.cards ?? colored.held ?? colored.named)?.filters ?? [];
    const controller = getController((colored.owner ?? colored.holder ?? colored.seat)?.text);
    return filter && isFieldFilter(filter)
      ? { per: getPrintedCount(colored.per) ?? 1, filter: { ...filter, controller }, unit: "colors" }
      : undefined;
  }
  const counts = matchFoldedClause({ clause, pattern: loose });
  const zone = (counts?.own ?? counts?.rival)?.text === "hand" ? "hand" : "trash";
  return counts
    ? {
        per: getPrintedCount(counts.per) ?? 1,
        filter: { zone, controller: counts.own ? "mine" : "opponent" },
        unit: zone === "hand" ? "cards" : "trash",
      }
    : undefined;
}

function getController(owner: string | undefined): Controller {
  if (owner === undefined) {
    return "any";
  }
  return /opponent|their/.test(owner) ? "opponent" : "mine";
}

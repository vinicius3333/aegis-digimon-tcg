import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

type Counted = Omit<Scaling, "per">;
type FieldParams = { cards: FoldedClause | undefined; owner: FoldedClause | undefined; unit: Scaling["unit"] };

const each = /^for (?:each|every (?<per>#))(?: of)? (?<counted>.+)$/;
const owners = "your opponent's |their |your ";

const forms: readonly PrintedForm<Counted>[] = [
  [
    /^(?<owner>your opponent's |your )?(?<cards>\{cards\})(?<holder> you have| your opponent has)?$/,
    ({ cards, owner, holder }) => countField({ cards, owner: owner ?? holder, unit: "cards" }),
  ],
  [
    /^(?:(?:this digimon's|its) digivolution cards|cards? in this digimon's digivolution cards|digivolution cards? this digimon has)$/,
    () => ({ filter: { controllerDefault: "mine" }, unit: "digivolutionCards" }),
  ],
  [
    /^(?:(?<owner>your opponent's|your) security cards|(?:security )?cards? in (?<holder>your opponent's|your) security stack)$/,
    ({ owner, holder }) => ({ filter: { controller: getPrintedOwner((owner ?? holder)?.text) }, unit: "security" }),
  ],
  [
    new RegExp(
      `^(?:color (?<owner>${owners})(?<cards>\\{cards\\}) (?:has|have)|color of (?<holder>${owners})(?<held>\\{cards\\})|(?<seat>${owners})(?<named>\\{cards\\})'s? colors?)$`,
    ),
    ({ owner, cards, holder, held, seat, named }) =>
      countField({ cards: cards ?? held ?? named, owner: owner ?? holder ?? seat, unit: "colors" }),
  ],
  [
    /^cards? (?:from (?<own>hand|trash)|in (?:your opponent's|their) (?<rival>hand|trash))$/,
    ({ own, rival }) => {
      const zone = (own ?? rival)?.text === "hand" ? "hand" : "trash";
      return {
        filter: { zone, controller: own ? "mine" : "opponent" },
        unit: zone === "hand" ? "cards" : "trash",
      };
    },
  ],
];

export function readPrintedScaling(clause: FoldedClause): Scaling | undefined {
  const { counted, per } = matchFoldedClause({ clause, pattern: each }) ?? {};
  const scaling = counted && readFirstMatch({ clause: counted, forms });
  return scaling && { per: getPrintedCount(per) ?? 1, ...scaling };
}

function countField({ cards, owner, unit }: FieldParams): Counted | undefined {
  const [filter] = cards?.filters ?? [];
  return filter && isFieldFilter(filter)
    ? { filter: { ...filter, controller: getPrintedOwner(owner?.text) }, unit }
    : undefined;
}

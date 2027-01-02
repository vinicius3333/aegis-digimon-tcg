import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getTrashAndStackCards } from "#api/customCards/suggestion/printed/getTrashAndStackCards";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readMovedScaling } from "#api/customCards/suggestion/printed/readMovedScaling";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";

type Counted = Omit<Scaling, "per">;
type FieldParams = {
  cards: FoldedClause | undefined;
  owner?: FoldedClause | undefined;
  isMine?: boolean;
  unit: Scaling["unit"];
};

const each = /^for (?:each|every(?: (?<per>#)(?! same-level))?)(?: of)? (?<counted>.+)$/;
const owners = "your opponent's |their |your ";

const forms: readonly PrintedForm<Counted>[] = [
  [
    /^(?<cards>\{cards\}|cards?) among the revealed cards$/,
    ({ cards }) => ({ filter: { ...cards?.filters[0], zone: "revealed" }, unit: "cards" }),
  ],
  [/^paid card$/, () => ({ unit: "cards", usePaidCount: true })],
  [
    /^(?<owner>your opponent's |their |your )?(?<cards>\{cards\})(?<holder> you have| your opponent has| they have)?$/,
    ({ cards, owner, holder }) => countField({ cards, owner: owner ?? holder, unit: "cards" }),
  ],
  [
    /^(?:(?:this digimon's|its) digivolution cards|cards? in this digimon's digivolution cards|digivolution cards? (?:this digimon|it) has)$/,
    () => ({ filter: { controllerDefault: "mine" }, unit: "digivolutionCards" }),
  ],
  [
    /^(?:(?<owner>your opponent's|your) security cards|(?:security )?cards? in (?<holder>your opponent's|your|both players') security stacks?|security cards? (?<seat>you have|your opponent has))$/,
    ({ owner, holder, seat }) => {
      const side = (owner ?? holder ?? seat)?.text;
      return { filter: { controller: side === "both players'" ? "any" : getPrintedOwner(side) }, unit: "security" };
    },
  ],
  [/^(?:this digimon's|its) colors$/, () => ({ filter: { isSelfRef: true }, unit: "colors" })],
  [/^that digimon's colors$/, () => ({ unit: "targetColors" })],
  [
    /^(?:(?:different )?colors? (?:in|of) (?:this digimon's|its) digivolution cards|(?:this digimon's|its) digivolution cards?'? colors)$/,
    () => ({ filter: { isSelfRef: true }, unit: "digivolutionCardColors" }),
  ],
  [
    /^(?:different )?colors? (?:(?<own>from trash)|in (?:your opponent's trash|(?<both>(?:both players' )?trashes)))$/,
    ({ own, both }) => {
      const controller = own ? "mine" : "opponent";
      return { filter: { zone: "trash", controller: both ? "any" : controller }, unit: "colors" };
    },
  ],
  [
    /^(?:point of )?memory (?<holder>you have|your opponent has)$/,
    ({ holder }) => ({ filter: { controller: getPrintedOwner(holder?.text) }, unit: "memory" }),
  ],
  [
    /^# same-level cards (?:this digimon's stack|this digimon|it) has$/,
    ({ all }) => (getPrintedCount(all) === 2 ? { unit: "sameLevelDigivolutionPairs" } : undefined),
  ],
  [/^dp (?:this digimon|it) has$/, () => ({ filter: { isSelfRef: true }, unit: "selfDP" })],
  [
    /^(?<owner>this (?:digimon|tamer)'s|its|your) link cards$/,
    ({ owner }) => ({
      filter: owner?.text === "your" ? { controller: "mine", kind: ["Digimon"] } : { isSelfRef: true },
      unit: "linkCards",
    }),
  ],
  [
    /^(?:this digimon's|its) level (?<level>#) digivolution cards$/,
    ({ level }) => {
      const printed = getPrintedCount(level);
      return printed === undefined ? undefined : { filter: { levels: [printed] }, unit: "digivolutionCards" };
    },
  ],
  [
    /^(?:your (?<cards>\{cards\}) with different names|(?<held>\{cards\}) you have with different names)$/,
    ({ cards, held }) => countField({ cards: cards ?? held, isMine: true, unit: "distinctNames" }),
  ],
  [
    /^digivolution cards? (?:of|under) # of your (?<cards>\{cards\})$|^# of your (?<held>\{cards\})'s? digivolution cards$/,
    ({ cards, held, all }) =>
      getPrintedCount(all) === 1
        ? countField({ cards: cards ?? held, isMine: true, unit: "digivolutionCardsOfFiltered" })
        : undefined,
  ],
  [
    /^digivolution cards? (?:(?:of|under|in|from) (?:any of |all of |each of )?your (?<cards>\{cards\})|your (?<holders>\{cards\}) (?:have|has))$|^your (?<held>\{cards\})'s? digivolution cards$/,
    ({ cards, holders, held }) =>
      countField({ cards: cards ?? holders ?? held, isMine: true, unit: "digivolutionCardsOfAllFiltered" }),
  ],
  [
    /^(?:digivolution cards? (?:of|under) )?your (?<cards>\{cards\})(?:'s? digivolution cards)? in the breeding area$/,
    ({ cards, all }) => {
      const counted = countField({ cards, isMine: true, unit: "digivolutionCardsOfFiltered" });
      return counted && /digivolution/.test(all?.text ?? "")
        ? { ...counted, filter: { ...counted.filter, zone: "breeding" } }
        : undefined;
    },
  ],
  [
    /^(?<first>\{cards\}) and each (?:of your )?(?<second>\{cards\}) you have$|^your (?<own>\{cards\}) and each of your (?<other>\{cards\})$/,
    ({ first, second, own, other }) => {
      const filters = [first ?? own, second ?? other].flatMap((cards) => cards?.filters ?? []);
      return filters.length === 2 && filters.every(isFieldFilter)
        ? { filter: { controller: "mine", or: filters }, unit: "cards" }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^(?:colors? (?<owner>${owners})(?<cards>\\{cards\\}) (?:has|have)|colors? (?:of|among) (?<holder>${owners})(?<held>\\{cards\\})|(?<seat>${owners})(?<named>\\{cards\\}) ?'s? colors?)$`,
    ),
    ({ owner, cards, holder, held, seat, named }) =>
      countField({ cards: cards ?? held ?? named, owner: owner ?? holder ?? seat, unit: "colors" }),
  ],
  [
    /^differently colored (?<cards>\{cards\})(?<holder> you have| your opponent has)$/,
    ({ cards, holder }) => countField({ cards, owner: holder, unit: "colors" }),
  ],
  [
    /^(?:(?:this digimon's|its) digivolution cards?'? colors?|color (?:of|in|among) (?:this digimon's|its) digivolution cards)$/,
    () => ({ filter: { controllerDefault: "mine" }, unit: "digivolutionCardColors" }),
  ],
  [
    /^(?:of )?(?:this digimon's|its|their) face-down digivolution cards$/,
    () => ({ filter: {}, unit: "selfFaceDownDigivolutionCards" }),
  ],
  [
    /^(?:total )?cards? in both (?:players'|player's) trash(?:es)?$/,
    () => ({ filter: { zone: "trash", controller: "any" }, unit: "trash" }),
  ],
  [
    /^(?<owner>your opponent's|their|your) face[- ]up security cards$/,
    ({ owner }) => ({ filter: { controller: getPrintedOwner(owner?.text), faceUp: true }, unit: "security" }),
  ],
  [
    /^(?<cards>\{cards\}) from trash (?:and|or) (?:in )?your (?<hosts>\{cards\})'s digivolution cards$/,
    (groups) => {
      const filter = getTrashAndStackCards(groups);
      return filter && { filter, unit: "cards" };
    },
  ],
  [
    /^(?<cards>\{cards\}) (?:in|of) (?:this digimon's|its) digivolution cards$/,
    ({ cards }) => ({ filter: { ...cards?.filters[0] }, unit: "digivolutionCards" }),
  ],
  [
    /^(?<cards>\{cards\}) (?:you have|(?<rival>your opponent has)) with (?<none>no )?digivolution cards$/,
    ({ cards, rival, none }) => {
      const counted = countField({ cards, owner: rival, unit: "cards" });
      return (
        counted && {
          ...counted,
          filter: {
            ...counted.filter,
            controller: rival ? "opponent" : "mine",
            digivolutionCards: none ? "none" : "hasAny",
          },
        }
      );
    },
  ],
  [
    /^(?<cards>\{cards\}) you have with the same name as this digimon$/,
    ({ cards }) => {
      const counted = cards?.filters[0]?.excludeSelf ? countField({ cards, isMine: true, unit: "cards" }) : undefined;
      return counted && { ...counted, filter: { ...counted.filter, isSameName: true } };
    },
  ],
  [
    /^(?:cards? (?<trash>from trash)|digivolution cards? (?:this digimon|it) has|cards? in this digimon's digivolution cards) with (?<look>.+)$/,
    ({ trash, look }) => {
      const nameOrTrait = readCardLook(look);
      return (
        nameOrTrait &&
        (trash
          ? { filter: { nameOrTrait, zone: "trash", controller: "mine" }, unit: "trash" }
          : { filter: { nameOrTrait }, unit: "digivolutionCards" })
      );
    },
  ],
  [
    /^(?<cards>\{cards\}) with (?:a different name|different names) from trash$/,
    ({ cards }) => ({
      filter: { ...cards?.filters[0], distinctNames: true, zone: "trash", controller: "mine" },
      unit: "trash",
    }),
  ],
  [
    /^(?<cards>\{cards\}) from trash$/,
    ({ cards }) => ({ filter: { ...cards?.filters[0], zone: "trash", controller: "mine" }, unit: "trash" }),
  ],
  [
    /^cards? (?:from (?<own>hand|trash)|in (?:your opponent's|their) (?<rival>hand|trash)|your opponent's (?<theirs>hand|trash) has)$/,
    ({ own, rival, theirs }) => {
      const zone = (own ?? rival ?? theirs)?.text === "hand" ? "hand" : "trash";
      return {
        filter: { zone, controller: own ? "mine" : "opponent" },
        unit: zone === "hand" ? "cards" : "trash",
      };
    },
  ],
];

export function readPrintedScaling(clause: FoldedClause): Scaling | undefined {
  const { counted, per } = matchFoldedClause({ clause, pattern: each }) ?? {};
  const scaling = counted && (readFirstMatch({ clause: counted, forms }) ?? readMovedScaling(counted));
  return scaling && { per: getPrintedCount(per) ?? 1, ...scaling };
}

function countField({ cards, owner, isMine, unit }: FieldParams): Counted | undefined {
  const [filter] = cards?.filters ?? [];
  return filter && isFieldFilter(filter)
    ? { filter: { ...filter, controller: isMine ? "mine" : getPrintedOwner(owner?.text) }, unit }
    : undefined;
}

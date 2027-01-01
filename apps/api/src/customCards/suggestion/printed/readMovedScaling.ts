import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import { CountedMove } from "#api/customCards/suggestion/printed/CountedMove";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getCountedMove } from "#api/customCards/suggestion/printed/getCountedMove";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { returnedCardColors } from "#api/customCards/suggestion/printed/returnedCardColors";

type Counted = Omit<Scaling, "per">;

const done = "(?<verb>deleted|placed|returned|suspended|trashed)";
const moved = String.raw`(?:cards?|(?<owner>your opponent's |your )?(?<cards>\{cards\}))`;
const source = "(?: (?:by|with) this (?:card's )?effect| this way)";

const forms: readonly PrintedForm<Counted>[] = [
  [/^one$/, () => ({ unit: "namedCount", countSource: CountedMove.ANY.value })],
  [new RegExp(`^${moved} ${done}${source}?$`), readMove],
  [new RegExp(`^(?:one|${moved}) this (?:card's )?effect ${done}$`), readMove],
  [
    new RegExp(`^${moved} you (?<verb>deleted?|placed?|return(?:ed)?|suspend(?:ed)?|trash(?:ed)?)${source}?$`),
    readMove,
  ],
  [new RegExp(`^${done} ${moved}$`), readMove],
  [
    /^level of the (?:deleted \{cards\}|\{cards\} (?:deleted (?:by this effect|this way)|this effect deleted))$/,
    () => ({ unit: "lastDeletedLevel" }),
  ],
  [
    /^card added to hand(?: by this effect| this way)$/,
    () => ({ unit: "namedCount", countSource: CountedMove.ADDED.value }),
  ],
  [
    /^(?<cards>\{cards\}) (?:played (?:by|with) this effect|this effect played)$/,
    ({ cards }) => ({ unit: "namedCount", countSource: CountedMove.PLAYED.value, filter: cards?.filters[0] }),
  ],
  [
    /^security cards? (?:you )?trashed(?: this way)?$/,
    () => ({ unit: "namedCount", countSource: CountedMove.SECURITY_TRASHED.value }),
  ],
  [
    /^(?:of )?(?:those|the) returned cards?'s? colors?$/,
    () => ({ unit: "namedCount", countSource: returnedCardColors }),
  ],
  [/^card (?<verb>placed) in this digimon's digivolution cards$/, readMove],
];

export function readMovedScaling(counted: FoldedClause): Counted | undefined {
  return readFirstMatch({ clause: counted, forms });
}

function readMove({ verb, owner, cards }: Record<string, FoldedClause | undefined>): Counted | undefined {
  const move = getCountedMove(verb?.text);
  const [filter] = cards?.filters ?? [];
  const controller = owner && (owner.text === "your" ? ("mine" as const) : ("opponent" as const));
  return (
    move && {
      unit: "namedCount",
      countSource: move,
      ...(filter && { filter: { ...filter, ...(controller && { controller }) } }),
    }
  );
}

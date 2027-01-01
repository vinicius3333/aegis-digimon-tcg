import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

export const eggDeckForms: readonly PrintedForm<Action>[] = [
  [
    /^place the top card of your (?<eggs>\{cards\}) deck (?:as this digimon's bottom digivolution card|under this digimon(?: as its bottom digivolution card)?)$/,
    ({ eggs }) => (areEggs(eggs) ? { kind: "PlaceUnder", fromEggDeck: true, target: selfTarget } : undefined),
  ],
  [
    /^return (?<cards># \{cards\}) from trash to the bottom of your (?<eggs>\{cards\}) deck$/,
    ({ cards, eggs }) => {
      const count = getPrintedCount(cards);
      return count !== undefined && areEggs(cards) && areEggs(eggs)
        ? {
            kind: "ReturnToEggDeck",
            target: { filter: { ...cards?.filters[0], controller: "mine", zone: "trash" }, count },
            from: ["trash"],
          }
        : undefined;
    },
  ],
];

function areEggs(cards: FoldedClause | undefined): boolean {
  return cards?.filters[0]?.kind?.join() === "DigiEgg";
}

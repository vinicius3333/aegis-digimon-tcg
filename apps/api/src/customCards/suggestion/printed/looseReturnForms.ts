import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readLooseCards } from "#api/customCards/suggestion/printed/readLooseCards";

const places: Readonly<Record<string, Filter>> = {
  trash: { zone: "trash", controller: "mine" },
  "your recycle bin": { zone: "trash", controller: "mine" },
  "your opponent's trash": { zone: "trash", controller: "opponent" },
  "their trash": { zone: "trash", controller: "opponent" },
  "hand or trash": { controller: "mine" },
  "trash or hand": { controller: "mine" },
  hand: { zone: "hand", controller: "mine" },
  "this digimon's digivolution cards": {
    zone: "digivolutionCards",
    controller: "mine",
    hostFilter: { isSelfRef: true },
  },
};
const underTamers: Filter = { zone: "underTamers", controller: "mine" };

export const looseReturnForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(
      `^(?:return|add) (?<cards>${printedPatterns.looseCards}) from (?:(?<source>${Object.keys(places).join("|")})|under (?:one of |any of )?your (?<holder>\\{cards\\})) to (?:(?<hand>hand)|the (?<end>top|bottom) of (?:the|your|their) deck(?<order> in any order)?)$`,
    ),
    ({ cards, source, holder, hand, end, order }) => {
      const place = source ? places[source.text] : getTamerPlace(holder?.filters[0]);
      const target = place && readLooseCards({ clause: cards, place });
      const deckEnd = end?.text === "top" ? "deckTop" : "deckBottom";
      const isEither = source?.text.includes(" or ") ?? false;
      const isPossible = !hand || (place?.controller === "mine" && place.zone !== "hand" && !isEither);
      return target && isPossible
        ? {
            kind: "Return",
            target,
            ...(isEither && { from: ["hand", "trash"] }),
            to: hand ? "hand" : deckEnd,
            ...(order && { order: "any" }),
          }
        : undefined;
    },
  ],
];

function getTamerPlace(holder: Filter | undefined): Filter | undefined {
  return JSON.stringify(holder) === '{"kind":["Tamer"]}' ? underTamers : undefined;
}

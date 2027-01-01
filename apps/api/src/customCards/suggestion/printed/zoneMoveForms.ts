import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const breedingArea = "(?:(?:your|the) )?breeding area";

export const zoneMoveForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^move # of your (?<cards>\\{cards\\}) (?:from|in) ${breedingArea} to (?:the|your) battle area$`),
    ({ all, cards }) => {
      const [filter] = cards?.filters ?? [];
      return all?.values[0] === 1 && filter?.kind?.join() === "Digimon" && isFieldFilter(filter)
        ? {
            kind: "MovePermanent",
            direction: "toBattle",
            target: { filter: { ...filter, controller: "mine", zone: "breeding" }, count: 1 },
          }
        : undefined;
    },
  ],
  [
    /^(?:move this digimon|this digimon (?:moves|(?<choice>may) move))(?: from the breeding area)?(?: to the battle area)?$/,
    ({ choice }) => ({
      kind: "MovePermanent",
      direction: "toBattle",
      target: selfTarget,
      ...(choice && { optional: true }),
    }),
  ],
  [
    new RegExp(
      `^(?:place|move) this digimon (?:to|in|into|on) (?:the|an|your) empty (?:space|slot) in ${breedingArea}$`,
    ),
    () => ({ kind: "MovePermanent", direction: "toBreeding", target: selfTarget }),
  ],
  [
    /^place (?<cards># \{cards\}) from (?<zone>hand|trash|hand or trash|trash or hand) (?:in|into) (?:the|your) battle area$/,
    ({ cards, zone }) => {
      const count = getPrintedCount(cards);
      const [filter] = cards?.filters ?? [];
      return count !== undefined && filter?.kind?.join() === "Option"
        ? {
            kind: "PlaceInBattleAreaSelf",
            target: { filter: { ...filter, controller: "mine" }, count, from: getPrintedZones(zone?.text) },
          }
        : undefined;
    },
  ],
  [
    /^<recovery \+(?<amount>#)(?: ?\(deck\))?> until (?:there are|you have) (?<total>#) (?:cards in your security stack|security cards)$/,
    ({ amount, total }) => {
      const recovered = getPrintedCount(amount);
      const untilSecurityCount = getPrintedCount(total);
      return recovered === undefined || untilSecurityCount === undefined
        ? undefined
        : { kind: "Recover", amount: recovered, untilSecurityCount };
    },
  ],
  [
    /^draw (?:cards )?until (?:you have|there are) # cards (?:in|from) hand$/,
    ({ all }) => {
      const untilHandSize = getPrintedCount(all);
      return untilHandSize === undefined ? undefined : { kind: "Draw", controller: "mine", amount: 1, untilHandSize };
    },
  ],
  [
    /^trash cards from hand until (?:it has|you have|there are) # (?:cards )?left(?: from hand)?$/,
    ({ all }) => {
      const untilHandSize = getPrintedCount(all);
      return untilHandSize === undefined
        ? undefined
        : { kind: "Trash", target: { filter: { controller: "mine", zone: "hand" }, count: "all", untilHandSize } };
    },
  ],
  [
    /^trash the top (?:stacked )?card of (?<target># of your \{cards\})$/,
    ({ target: printed }) => {
      const target = readPrintedTarget({ clause: printed });
      return target?.count === 1 ? { kind: "Trash", target: { ...target, topCardOnly: true } } : undefined;
    },
  ],
  [
    /^(?<verb>unsuspend|suspend) this digimon or (?<other># of your \{cards\})$/,
    ({ verb, other }) => {
      const target = readPrintedTarget({ clause: other });
      return target?.count === 1
        ? {
            kind: verb?.text === "suspend" ? "Suspend" : "Unsuspend",
            target: { filter: { isSelfRef: true }, orFilters: [target.filter], count: 1 },
          }
        : undefined;
    },
  ],
];

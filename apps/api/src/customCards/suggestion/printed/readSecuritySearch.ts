import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const card = String.raw`# (?:\{cards\}|card)`;
const foundForms = [
  String.raw` for (?<cards>${card})(?:,reveal it)?(?:,? ?and |,)add it to hand`,
  String.raw` for (?<sought>${card}),? ?and play it without paying the cost`,
  String.raw`,reveal (?<shown>${card}) from it,? ?and add it to hand`,
  String.raw`(?:\.|,and )(?<choice>you may )?add (?<added>${card}) among (?:it|them) to hand`,
  String.raw`(?:\.|,and )you may play (?<played>${card}) among (?:it|them) without paying the cost`,
].join("|");
const recovered = String.raw`(?:\.if you (?:do|did|added(?: a card| cards)?(?: to hand)?),<recovery \+(?<amount>#) ?\(deck\) ?>)?`;
const search = new RegExp(
  `^(?<optional>you may )?search your security stack(?:${foundForms})${recovered}(?: ?\\.?(?:then,)?|,(?:and )?(?:then,? ?)?| and(?: then)? )shuffle your security stack$`,
);

export function readSecuritySearch(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: search });
  const chosen = printed?.cards ?? printed?.shown ?? printed?.added ?? printed?.played ?? printed?.sought;
  if (!printed || getPrintedCount(chosen) !== 1) {
    return undefined;
  }
  const { sought, amount, optional, choice } = printed;
  const played = printed.played ?? sought;
  const found = chosen?.filters[0] ?? {};
  const filter: Filter = printed.played && isNameOnlyFilter(found) ? { ...found, kind: ["Digimon", "Tamer"] } : found;
  const recovery = getPrintedCount(amount);
  const isOption = filter.kind?.includes("Option") || !filter.kind;
  if (played && isOption) {
    return undefined;
  }
  return [
    played
      ? {
          kind: "SearchSecurity",
          target: { filter: { ...filter, controller: "mine" }, count: 1 },
          then: { kind: "PlayWithoutCost", source: "security", payCost: false, ...(!sought && { optional: true }) },
          ...(optional && { optional: true }),
        }
      : {
          kind: "Search",
          controller: "mine",
          filter: { ...filter, zone: "security", controller: "mine" },
          count: 1,
          to: "hand",
          searchZone: "security",
          ...((optional ?? choice) && { optional: true }),
        },
    ...(recovery === undefined
      ? []
      : [
          {
            kind: "SecurityManipulation",
            op: "addTop",
            controller: "mine",
            source: "deck",
            amount: recovery,
            condition: { kind: "ifThisEffectActed" },
          },
        ]),
    { kind: "SecurityManipulation", op: "shuffle", controller: "mine" },
  ] as Action[];
}

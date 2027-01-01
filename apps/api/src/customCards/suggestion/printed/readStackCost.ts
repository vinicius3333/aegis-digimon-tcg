import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { costHost } from "#api/customCards/suggestion/printed/costHost";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const loose = String.raw`(?:any )?(?<cards>(?<upTo>up to )?# (?:\{cards\}|cards?))`;
const stacked = String.raw`(?:any )?(?<cards>(?<upTo>up to )?# digivolution (?:\{cards\}|cards?))`;
const ownStack = "(?:from|in|of) (?:this digimon's|its) digivolution cards?";
const ownDeck = "the (?<end>top|bottom) of (?:the|your|their) deck";
const holders = String.raw`(?:(?<one>#) of |any of )?your (?<host>\{cards\})`;
const faceDownStacks: Readonly<Record<string, "trashBottomFaceDownUnderTamer" | "trashBottomFaceDownUnderDigimon">> = {
  '{"kind":["Tamer"]}': "trashBottomFaceDownUnderTamer",
  '{"kind":["Digimon"]}': "trashBottomFaceDownUnderDigimon",
};

const forms: readonly PrintedForm<Cost>[] = [
  [
    /^trashing (?:the|(?<count>#)) bottom face-down cards? (?:from )?under (?:any|#) of your (?<holder>tamers?|digimon|\{cards\})$/,
    ({ count, holder }) => trashFaceDown({ count, holder }),
  ],
  [
    /^trashing any of your (?<holder>digimon|\{cards\})'s bottom face-down digivolution card$/,
    ({ holder }) => trashFaceDown({ count: undefined, holder }),
  ],
  [
    /^trashing this digimon's bottom (?<count># )?(?<face>face-down )?digivolution cards?$/,
    ({ count, face }) => ({
      kind: "trash",
      target: {
        filter: { isSelfRef: true, zone: "digivolutionCards", ...(face && { faceDown: true }), position: "bottom" },
        count: getPrintedCount(count) ?? 1,
      },
    }),
  ],
  [
    /^trashing (?<owner>this digimon's|its) bottom (?<count>#) face-down or (?<look>\[\*\]) trait digivolution cards$/,
    ({ owner, count: printed, look }, subject) => {
      const count = getPrintedCount(printed);
      return count === undefined || (owner?.text === "its" && !subject?.isSelf)
        ? undefined
        : {
            kind: "trash",
            target: {
              filter: {
                zone: "digivolutionCards",
                hostFilter: { isSelfRef: true },
                withinBottomN: count,
                faceDownOrTrait: { tokens: (look?.values ?? []).map(String), match: "trait" },
              },
              count,
            },
          };
    },
  ],
  [
    /^trashing # of your (?<host>\{cards\})'s bottom (?<count># )?(?<face>face-down )?digivolution cards?$/,
    ({ all, host, count: printed, face }) => {
      const [holder] = host?.filters ?? [];
      const count = getPrintedCount(printed) ?? 1;
      return holder && isFieldFilter(holder) && getPrintedCount(all) === 1
        ? {
            kind: "trash",
            target: {
              filter: {
                controller: "mine",
                zone: "digivolutionCards",
                ...(face && { faceDown: true }),
                withinBottomN: count,
                sameHost: true,
                hostFilter: { ...holder, controller: "mine" },
              },
              count,
            },
            bindHostAs: costHost,
          }
        : undefined;
    },
  ],
  [
    /^trashing (?:any )?(?<cards># (?:of this digimon's (?<zone>digivolution|link) cards|(?<only>digivolution|link) cards? (?:of|from|under) this digimon))$/,
    ({ cards, zone, only }) => {
      const count = getPrintedCount(cards);
      const isLink = (zone ?? only)?.text === "link";
      return count === undefined
        ? undefined
        : {
            kind: "trash",
            target: { filter: { isSelfRef: true, zone: isLink ? "linked" : "digivolutionCards" }, count },
          };
    },
  ],
  [
    new RegExp(`^trashing ${loose} ${ownStack}$`),
    ({ cards, upTo }) => trashStacked({ cards, upTo, host: { isSelfRef: true } }),
  ],
  [
    new RegExp(`^trashing (?:${loose} (?:from|in|of) ${holders}'s? digivolution cards?)$`),
    ({ cards, upTo, one, host }) => trashHeld({ cards, upTo, one, host }),
  ],
  [
    new RegExp(`^trashing ${stacked} (?:from|in|of|under) ${holders}$`),
    ({ cards, upTo, one, host }) => trashHeld({ cards, upTo, one, host }),
  ],
  [
    /^trashing (?<count>#) of (?:any of )?your (?<host>\{cards\})'s? link cards?$/,
    ({ count: printed, host }) => {
      const [holder] = host?.filters ?? [];
      const count = getPrintedCount(printed);
      return holder && isFieldFilter(holder) && count !== undefined
        ? { kind: "trash", target: { filter: { ...holder, controller: "mine", zone: "linked" }, count } }
        : undefined;
    },
  ],
  [
    /^trashing (?<cards># \{cards\}) from (?:any of )?your (?<host>\{cards\})'s? digivolution cards or link cards$/,
    ({ cards, host }) => {
      const count = getPrintedCount(cards);
      return count !== undefined && isAnyDigimon(host?.filters[0])
        ? {
            kind: "trash",
            target: {
              filter: { ...cards?.filters[0], controller: "mine", zone: "digivolutionCardsOrLinkCards" },
              count,
            },
          }
        : undefined;
    },
  ],
  [
    /^trashing (?<cards># \{cards\}) from hand or (?:in |from )?(?:(?<own>this digimon's)|(?:(?:any|#) of )?your (?<host>\{cards\})'s?) digivolution cards$/,
    ({ cards, own, host }) => {
      const count = getPrintedCount(cards);
      return count !== undefined && (own || isAnyDigimon(host?.filters[0]))
        ? {
            kind: "trash",
            target: {
              filter: { ...cards?.filters[0], controller: "mine" },
              count,
              ...(own && { source: "thisDigimon" as const }),
              from: ["hand", "digivolutionCards"],
            },
          }
        : undefined;
    },
  ],
  [
    /^trashing (?<cards># (?<owner>of your )?\{cards\}) in (?:the|your) battle area$/,
    ({ cards, owner }) => {
      const [filter] = cards?.filters ?? [];
      const count = getPrintedCount(cards);
      return count !== undefined && filter?.kind?.join() === "Option"
        ? {
            kind: "trash",
            target: {
              filter: {
                ...filter,
                zone: "battleArea",
                controller: owner ? "mine" : "any",
                placedInBattleAreaByEffect: true,
              },
              count,
            },
          }
        : undefined;
    },
  ],
  [
    new RegExp(`^returning ${loose} ${ownStack} to (?:the bottom of (?:the|your) deck|(?<hand>hand))$`),
    ({ cards, upTo, hand }) => {
      const count = getPrintedCount(cards);
      return count === undefined || upTo
        ? undefined
        : {
            kind: "return",
            target: {
              filter: {
                ...cards?.filters[0],
                controller: "mine",
                zone: "digivolutionCards",
                hostFilter: { isSelfRef: true },
              },
              count,
            },
            to: hand ? "hand" : "deckBottom",
          };
    },
  ],
  [
    /^returning (?<cards># \{cards\}) from (?:that|those) digimon's digivolution cards to (?:the bottom of (?:the|your) deck|(?<hand>hand))$/,
    ({ cards, hand }, subject) => {
      const count = getPrintedCount(cards);
      return count === undefined || subject?.sourceRef !== "triggerSubject"
        ? undefined
        : {
            kind: "return",
            target: {
              filter: {
                ...cards?.filters[0],
                controller: "mine",
                zone: "digivolutionCards",
                hostFilter: { isTriggerSource: true },
              },
              count,
            },
            to: hand ? "hand" : "deckBottom",
          };
    },
  ],
  [
    /^returning (?<cards># \{cards\}) from (?:this digimon's digivolution cards or (?:from )?trash|trash or (?:from )?this digimon's digivolution cards) to the bottom of (?:the|your) deck$/,
    ({ cards }) => {
      const count = getPrintedCount(cards);
      return count === undefined
        ? undefined
        : {
            kind: "return",
            target: {
              filter: { ...cards?.filters[0], controller: "mine", zone: ["trash", "digivolutionCards"] },
              count,
              source: "thisDigimon",
            },
            to: "deckBottom",
          };
    },
  ],
  [
    new RegExp(`^returning ${loose} from (?:your opponent's|their) trash to ${ownDeck}$`),
    ({ cards, upTo, end }) => {
      const count = getPrintedCount(cards);
      return count === undefined || upTo
        ? undefined
        : {
            kind: "return",
            target: { filter: { ...cards?.filters[0], controller: "opponent", zone: "trash" }, count },
            to: end?.text === "top" ? "deckTop" : "deckBottom",
          };
    },
  ],
  [
    /^trashing (?<count>#) same-level (?:digivolution )?cards (?:from|in|of) (?:(?:this digimon's|its)|(?<one>#) of your (?<host>\{cards\})'s?) digivolution cards$/,
    ({ count, one, host }) => {
      const [holder] = host?.filters ?? [];
      const target: Target = {
        filter: { isSelfRef: true, zone: "digivolutionCards", sameLevelPair: true },
        count: 2,
        from: ["digivolutionCards"],
      };
      if (getPrintedCount(count) !== 2 || (one && (getPrintedCount(one) !== 1 || !holder || !isFieldFilter(holder)))) {
        return undefined;
      }
      return holder
        ? {
            kind: "trash",
            target: {
              filter: {
                controller: "mine",
                zone: "digivolutionCards",
                sameHost: true,
                sameLevelPair: true,
                hostFilter: { ...holder, controller: "mine" },
              },
              count: 2,
            },
            bindHostAs: costHost,
          }
        : { kind: "trash", target };
    },
  ],
  [
    /^trashing the top (?:(?<count>#) cards|card) of your deck$/,
    ({ count }) => ({
      kind: "trash",
      target: { filter: { controller: "mine", zone: "deck" }, count: getPrintedCount(count) ?? 1 },
    }),
  ],
];

export function readStackCost({ clause, subject }: { clause: FoldedClause; subject?: Target }): Cost | undefined {
  return readFirstMatch({ clause, forms, subject });
}

type FaceDownParams = Record<"count" | "holder", FoldedClause | undefined>;

function trashFaceDown({ count, holder }: FaceDownParams): Cost | undefined {
  const [filter = { kind: [/^tamers?$/.test(holder?.text ?? "") ? "Tamer" : "Digimon"] }] = holder?.filters ?? [];
  const kind = faceDownStacks[JSON.stringify(filter)];
  const amount = getPrintedCount(count) ?? 1;
  if (kind === "trashBottomFaceDownUnderDigimon") {
    return amount === 1 ? { kind, controller: "mine" } : undefined;
  }
  return kind && { kind, controller: "mine", count: amount };
}

type HeldParams = Record<"cards" | "upTo" | "one" | "host", FoldedClause | undefined>;

function trashHeld({ cards, upTo, one, host }: HeldParams): Cost | undefined {
  const [holder] = host?.filters ?? [];
  const cost = holder && isFieldFilter(holder) ? trashStacked({ cards, upTo, host: holder }) : undefined;
  if (!cost?.target || !one) {
    return cost;
  }
  return getPrintedCount(one) === 1
    ? {
        ...cost,
        target: { ...cost.target, filter: { ...cost.target.filter, sameHost: true } },
        bindHostAs: costHost,
      }
    : undefined;
}

type StackedParams = { cards: FoldedClause | undefined; upTo: FoldedClause | undefined; host: Filter };

function trashStacked({ cards, upTo, host }: StackedParams): Cost | undefined {
  const count = getPrintedCount(cards);
  if (count === undefined) {
    return undefined;
  }
  if (cards?.filters.length === 0 && !upTo && host.isSelfRef) {
    return { kind: "trash", target: { filter: { isSelfRef: true, zone: "digivolutionCards" }, count } };
  }
  return {
    kind: "trash",
    target: {
      filter: {
        ...cards?.filters[0],
        controller: "mine",
        zone: "digivolutionCards",
        hostFilter: host,
      },
      count,
      ...(upTo && { upTo: true, minimum: 1 }),
    },
  };
}

function isAnyDigimon(filter: Filter | undefined): boolean {
  return JSON.stringify(filter) === '{"kind":["Digimon"]}';
}

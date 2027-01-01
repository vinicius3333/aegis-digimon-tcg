import type { SubTriggerAction, SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isLookOnlyFilter } from "#api/customCards/suggestion/printed/isLookOnlyFilter";
import {
  type PrintedForm,
  type PrintedGroups,
  readFirstMatch,
} from "#api/customCards/suggestion/printed/readFirstMatch";

const effects = "(?:an effect|effects)";
const byWhom = `(?:${effects}|(?<ours>one of your effects|your effects))`;
const host = String.raw`(?:(?<self>this (?:digimon|tamer))|(?:any (?:of )?|one of )?(?:(?<rival>your opponent's|an opponent's)|your) (?<holder>\{cards\}))`;
const card = String.raw`(?:(?:an? )?(?<described>\{cards\})|(?<hidden>face-down cards))`;

const forms: readonly PrintedForm<SubTriggerAction>[] = [
  [
    new RegExp(`^${byWhom} (?:places?|adds?) (?:a )?digivolution cards? (?:under|to) ${host}$`),
    (groups) => watchAdded({ groups, filter: { byEffect: true, ...(groups.ours && { byOwnEffect: true }) } }),
  ],
  [
    new RegExp(`^${effects} adds? (?:cards )?to ${host}'s? digivolution cards$`),
    (groups) => watchAdded({ groups, filter: { byEffect: true } }),
  ],
  [
    new RegExp(`^${effects} adds? cards to the digivolution cards of ${host}$`),
    (groups) => watchAdded({ groups, filter: { byEffect: true } }),
  ],
  [
    new RegExp(`^${effects} (?:places?|adds?) ${card} (?:in|to|as) ${host}'s? digivolution cards$`),
    (groups) => watchAdded({ groups, filter: { byEffect: true } }),
  ],
  [
    new RegExp(`^${card} (?:is|are) placed (?:in|to|as) ${host}'s? digivolution cards$`),
    (groups) => watchAdded({ groups, filter: {} }),
  ],
  [
    new RegExp(
      `^(?:a card is|cards are|${card} (?:is|are)) placed under ${host}(?<bottom> as (?:its|their) bottom digivolution cards?)?$`,
    ),
    (groups) => {
      const watcher = watchAdded({ groups, filter: {} });
      return watcher && groups.bottom ? { ...watcher, addedDigivolutionCardsPosition: "bottom" } : watcher;
    },
  ],
  [
    /^(?:effects place this digimon's top stacked card as its bottom digivolution card|an effect places the top card of this digimon in its digivolution cards)$/,
    () => ({
      kind: "SubTrigger",
      event: "onAddDigivolutionCards",
      sourceFilter: { isSelfRef: true, byEffect: true },
      requirePlacedOwnTopAtStackBottom: true,
      actions: [],
    }),
  ],
  [
    /^(?:an effect|effects) places? the top (?:stacked )?card of one of your (?<cards>\{cards\}) in (?:an? )?(?<stack>\{cards\})'s digivolution cards$/,
    ({ cards, stack }) =>
      [cards, stack].every((printed) => JSON.stringify(printed?.filters) === '[{"kind":["Digimon"]}]')
        ? {
            kind: "SubTrigger",
            event: "onAddDigivolutionCards",
            sourceFilter: { controller: "mine", kind: ["Digimon"], byEffect: true },
            requirePlacedOwnTopAtStackBottom: true,
            actions: [],
          }
        : undefined,
  ],
  [
    new RegExp(
      `^${effects} trash(?:es)? (?:any of )?(?:(?:a )?digivolution cards? (?:of|from)|(?:a card|cards) (?:from )?under) ${host}$`,
    ),
    (groups) => watchTrashed({ groups, filter: { byEffect: true } }),
  ],
  [
    new RegExp(`^${effects} trash(?:es)? (?:any of )?${host}'s? digivolution cards$`),
    (groups) => watchTrashed({ groups, filter: { byEffect: true } }),
  ],
  [
    new RegExp(`^(?:a digivolution card of ${host}|one of your opponent's digivolution cards) is trashed$`),
    (groups) =>
      groups.self || groups.holder
        ? watchTrashed({ groups, filter: {} })
        : watch({ event: "whenDigivolutionTrashed", sourceFilter: { kind: ["Digimon"], controller: "opponent" } }),
  ],
  [
    new RegExp(`^(?:one of |any of )?${host}'s? digivolution cards? (?:is|are) trashed(?<effect> by ${effects})?$`),
    (groups) => watchTrashed({ groups, filter: groups.effect ? { byEffect: true } : {} }),
  ],
  [
    new RegExp(`^${effects} trash(?:es)? face-down digivolution cards (?:of|from) ${host}$`),
    (groups) => {
      const sourceFilter = groups.self ? undefined : getHost(groups);
      return (
        sourceFilter && {
          ...watch({ event: "onDigivolutionCardsDiscardedBatch", sourceFilter }),
          requireByEffect: true,
          requireFaceDownDigivolutionCardTrashed: true,
        }
      );
    },
  ],
  [
    /^an effect trashes this (?:digivolution card|card from (?:the )?digivolution cards)$/,
    () => ({
      ...watch({ event: "onDigivolutionCardsDiscardedBatch", sourceFilter: { isSelfRef: true } }),
      requireByEffect: true,
    }),
  ],
  [
    new RegExp(`^the top stacked card of ${host} is trashed$`),
    (groups) => {
      const sourceFilter = getHost(groups);
      return sourceFilter && watch({ event: "whenDigimonTopTrashed", sourceFilter });
    },
  ],
  [
    /^(?:any )?(?<cards>\{cards\}) (?:(?:returns?|(?:is|are) (?:returned|placed)) (?:to|at) the bottom of the deck from this digimon's digivolution cards|(?:is|are) (?:returned|placed) from this digimon's digivolution cards (?:to|at) the bottom of the deck)$/,
    ({ cards }) => {
      const look = cards?.filters[0];
      return isLookOnlyFilter(look)
        ? watch({ event: "onDigivolutionCardReturnToDeckBottom", sourceFilter: { isSelfRef: true, ...look } })
        : undefined;
    },
  ],
];

export function readDigivolutionCardEvent(clause: FoldedClause): SubTriggerAction | undefined {
  return readFirstMatch({ clause, forms });
}

type HostParams = { groups: PrintedGroups; filter: Filter };

function watchAdded({ groups, filter }: HostParams): SubTriggerAction | undefined {
  const { described, hidden } = groups;
  const holder = getHost(groups);
  return (
    holder && {
      ...watch({ event: "onAddDigivolutionCards", sourceFilter: { ...holder, ...filter } }),
      ...(described && { addedDigivolutionCardFilter: described.filters[0] }),
      ...(hidden && { addedDigivolutionCardFilter: { faceDown: true } }),
    }
  );
}

function watchTrashed({ groups, filter }: HostParams): SubTriggerAction | undefined {
  const holder = getHost(groups);
  return holder && watch({ event: "whenDigivolutionTrashed", sourceFilter: { ...holder, ...filter } });
}

function getHost({ self, rival, holder }: PrintedGroups): Filter | undefined {
  if (self) {
    return { isSelfRef: true };
  }
  const [filter] = holder?.filters ?? [];
  return filter && isFieldFilter(filter) ? { ...filter, controller: rival ? "opponent" : "mine" } : undefined;
}

function watch({ event, sourceFilter }: { event: SubTriggerEvent; sourceFilter: Filter }): SubTriggerAction {
  return { kind: "SubTrigger", event, sourceFilter, actions: [] };
}

import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { SubTriggerAction, SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getEitherCards } from "#api/customCards/suggestion/printed/getEitherCards";
import { getHeldCards } from "#api/customCards/suggestion/printed/getHeldCards";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isPlayableFilter } from "#api/customCards/suggestion/printed/isPlayableFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readDescribedEvent } from "#api/customCards/suggestion/printed/readDescribedEvent";
import { readDigivolutionCardEvent } from "#api/customCards/suggestion/printed/readDigivolutionCardEvent";
import { readDigivolutionEvent } from "#api/customCards/suggestion/printed/readDigivolutionEvent";
import { readEffectEvent } from "#api/customCards/suggestion/printed/readEffectEvent";
import { readFieldEvent } from "#api/customCards/suggestion/printed/readFieldEvent";
import {
  type PrintedForm,
  type PrintedGroups,
  readFirstMatch,
} from "#api/customCards/suggestion/printed/readFirstMatch";
import { readSecurityEvent } from "#api/customCards/suggestion/printed/readSecurityEvent";
import type { Watcher } from "#api/customCards/suggestion/printed/Watcher";

const described = String.raw`(?:an? )?(?<cards>\{cards\}(?:,? or (?:an? )?\{cards\})?)`;

const forms: readonly PrintedForm<Watcher>[] = [
  [
    /^you play (?:an? )?(?<cards>\{cards\})$/,
    ({ cards }) => {
      const { isSameName, ...filter } = cards?.filters[0] ?? {};
      const watcher =
        cards &&
        isSameName &&
        watchField({
          event: "whenPlayed",
          cards: { ...cards, filters: [filter] },
          controller: "mine",
          details: { nameMatchesInheritedHost: true },
        });
      return watcher ? { ...watcher, oncePerTiming: true } : undefined;
    },
  ],
  [
    new RegExp(
      String.raw`^(?:you|(?<rival>(?:your|an) opponent)|(?<any>a player|you or your opponent)) (?:plays?|(?<attack>attacks? with)) ${described}(?: (?:that has|with) (?:an? )?(?<held>\{cards\}) in (?:its|their) digivolution cards)?(?:(?<stack> from (?:(?:any|one) of your \{cards\}'s? )?digivolution cards)|(?<trash> from trash)|(?<effect> (?:by|using) (?:an effect|effects)))?$`,
    ),
    ({ rival, any, attack, cards, held, stack, trash, effect }) => {
      const heldCards = getHeldCards(held);
      const isMixed = attack ? (any ?? stack ?? trash ?? effect) : held;
      return isMixed || (held && !heldCards)
        ? undefined
        : watchField({
            event: attack ? (rival ? "whenOpponentAttacks" : "whenAttacking") : "whenPlayed",
            cards,
            controller: getController({ rival, any }),
            details: {
              ...heldCards,
              ...(stack && { fromDigivolution: true }),
              ...(trash && { zone: "trash" as const }),
              ...(effect && { byEffect: true }),
            },
          });
    },
  ],
  [
    /^you attack with (?:an? )?(?<cards>\{cards\}) or is level (?<level>#) or higher$/,
    ({ cards, level }) => {
      const { nameOrTrait, ...filter } = cards?.filters[0] ?? {};
      const value = getPrintedCount(level);
      return (
        cards &&
        nameOrTrait &&
        watchField({
          event: "whenAttacking",
          cards: { ...cards, filters: [filter] },
          controller: "mine",
          details: { or: [{ nameOrTrait }, { levelComparison: { op: "gte", value } }] },
        })
      );
    },
  ],
  [
    /^(?:you )?place (?:an? )?(?<cards>\{cards\}) in (?:your|the) battle area$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && (isNameOnlyFilter(filter) || filter.kind?.join() === "Option")
        ? watch({ event: "whenOptionPlayed", sourceFilter: { ...filter, controller: "mine" } })
        : undefined;
    },
  ],
  [
    /^(?:an? )?(?<cards>\{cards\}|card) returns? from trash to hand$/,
    ({ cards }) =>
      watch({
        event: "whenCardReturnsFromTrashToHand",
        sourceFilter: { ...cards?.filters[0], controllerDefault: "mine" },
      }),
  ],
  [
    /^(?:your hand is trashed from|(?:a card is|cards are) trashed from hand|an effect trashes (?:a card|cards) from hand|effects trash cards from hand)$/,
    () => ({
      kind: "SubTrigger",
      event: "whenHandTrashed",
      fireCondition: { kind: "triggerHandTrashedSeat", seat: "mine" },
      actions: [],
    }),
  ],
  [
    /^(?:(?:a )?digivolution cards? (?:is|are) placed under this digimon|effects? (?:place|add)s? digivolution cards (?:under|to) this digimon)$/,
    () => watch({ event: "onAddDigivolutionCards", sourceFilter: { isSelfRef: true } }),
  ],
  [
    /^(?:a digivolution card is|digivolution cards are) trashed (?:from (?:under )?this digimon|from this digimon's digivolution cards)$/,
    () => watch({ event: "whenDigivolutionTrashed", sourceFilter: { isSelfRef: true } }),
  ],
  [
    /^(?:your opponent's|an opponent's) effects? would delete this digimon$/,
    () => ({
      kind: "Replacement",
      event: "wouldBeDeleted",
      leaveCause: "byOpponentEffect",
      sourceFilter: { isSelfRef: true },
      actions: [],
    }),
  ],
  [
    /^an effect would remove this digimon from the battle area$/,
    () => ({
      kind: "Replacement",
      event: "wouldLeavePlay",
      leaveCause: "byEffect",
      sourceFilter: { isSelfRef: true },
      actions: [],
    }),
  ],
  [
    new RegExp(
      String.raw`^you would (?:play|(?<use>use)) (?:(?<count>#) )?${described}(?<xros> with (?:a )?digixros requirements?)?(?<hand> from hand)?$`,
    ),
    ({ use, count, cards, xros, hand }) => {
      const filter = getEitherCards(cards);
      return !filter || (count && count.values[0] !== 1) || (use && (xros || filter.kind?.join() !== "Option"))
        ? undefined
        : {
            kind: "Replacement",
            event: "wouldBePlayed",
            sourceFilter: {
              ...filter,
              controllerDefault: "mine",
              ...(xros && { hasDigiXrosRequirement: true }),
              ...(hand && { zone: "hand" as const }),
            },
            actions: [],
          };
    },
  ],
];

export function readPrintedTrigger(clause: FoldedClause): Watcher[] | undefined {
  const named = readDescribedEvent(clause);
  return named
    ? readPrintedTrigger(named.event)?.map((watcher) => ({ ...watcher, condition: named.condition }))
    : (readSingleEvent(clause) ?? readEitherEvent(clause));
}

function readSingleEvent(clause: FoldedClause): Watcher[] | undefined {
  const single =
    readFirstMatch({ clause, forms }) ??
    readDigivolutionEvent(clause) ??
    readDigivolutionCardEvent(clause) ??
    readSecurityEvent(clause);
  return single ? [single] : (readEffectEvent(clause) ?? readFieldEvent(clause));
}

function readEitherEvent(clause: FoldedClause): Watcher[] | undefined {
  for (const { index } of clause.text.matchAll(/(?:,| )or (?:when )?/g)) {
    const joined = matchFoldedClause({
      clause,
      pattern: new RegExp(`^(?<first>.{${index}})(?:,| )or (?:when )?(?<second>.+)$`),
    });
    const first = joined?.first && readSingleEvent(joined.first);
    const [actor] =
      /^(?:an effect|effects|you|(?:your|an) opponent|a player|this (?:digimon|tamer) would) /.exec(
        joined?.first?.text ?? "",
      ) ?? [];
    const second =
      first &&
      joined?.second &&
      (readPrintedTrigger(joined.second) ??
        (actor && readSingleEvent({ ...joined.second, text: actor + joined.second.text })));
    if (first && second) {
      return [...first, ...second];
    }
  }
  return undefined;
}

type WatchParams = { event: SubTriggerEvent; sourceFilter: Filter };

function watch({ event, sourceFilter }: WatchParams): SubTriggerAction {
  return { kind: "SubTrigger", event, sourceFilter, actions: [] };
}

type Seat = "any" | "mine" | "opponent";

function getController({ rival, any }: PrintedGroups): Seat {
  if (any) {
    return "any";
  }
  return rival ? "opponent" : "mine";
}

type FieldParams = {
  event: SubTriggerEvent;
  cards: FoldedClause | undefined;
  controller: Seat;
  details?: Filter;
};

function watchField({ event, cards, controller, details }: FieldParams): SubTriggerAction | undefined {
  const filter = getEitherCards(cards);
  const isKnown = event === "whenPlayed" ? isPlayableFilter : isFieldFilter;
  return filter && isKnown(filter) ? watch({ event, sourceFilter: { ...filter, ...details, controller } }) : undefined;
}

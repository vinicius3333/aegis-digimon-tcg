import type { SubTriggerAction, SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getEitherCards } from "#api/customCards/suggestion/printed/getEitherCards";
import { getHeldCards } from "#api/customCards/suggestion/printed/getHeldCards";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { isPlayableFilter } from "#api/customCards/suggestion/printed/isPlayableFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { type PrintedGroups } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readBattleLoser } from "#api/customCards/suggestion/printed/readBattleLoser";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";
import { printedLeaveCauses } from "#api/customCards/suggestion/printed/printedLeaveCauses";
import type { Watcher } from "#api/customCards/suggestion/printed/Watcher";

type Side = "self" | "mine" | "opponent" | "any";
type Subject = { side: Side; filter: Filter };
type ReadEvent = (subject: Subject, groups: PrintedGroups) => Watcher[] | undefined;

const causes = Object.keys(printedLeaveCauses).join("|");
const selfVerbs =
  "(?:'s attack| an effect would| ?(?:would|(?:un)?suspends?|attacks?|blocks?|digivolves?|is|gets?|deletes?|wins?|checks?|leaves?)\\b)";
const described = String.raw`(?<cards>\{cards\}(?: or (?:an? )?\{cards\})?)(?: on the field)?(?<fewer> with as many (?:or fewer digivolution cards as this digimon|digivolution cards as this digimon or fewer))?(?: (?:that has|with) (?:an? )?(?<held>\{cards\}) in (?:its|their) digivolution cards)?(?<verb>.+)$`;
const subjects: readonly (readonly [Side, RegExp])[] = [
  [
    "self",
    new RegExp(`^this (?:digimon|tamer)(?: with (?<look>.+?)| has (?<owned>.+?) and)?(?=${selfVerbs})(?<verb>.+)$`),
  ],
  [
    "opponent",
    new RegExp(`^(?:any of |one of )?(?:your opponent's|an opponent's|their) (?<tokens>tokens or )?${described}`),
  ],
  ["mine", new RegExp(`^(?:any of |one of |(?<other>another of ))?your (?<tokens>tokens or )?${described}`)],
  ["any", new RegExp(`^(?:an? |any |(?<other>another ))?${described}`)],
];
const owned = String.raw`(?:any of |one of )?(?:your opponent's|an opponent's|your) \{cards\}`;
const eitherSide = new RegExp(`^(?<first>${owned}) or (?<second>${owned})(?<verb>.+)$`);
const playing = /(?:^ (?:is|are)| would be) played\b/;
const attacksPlayer: Condition = { kind: "attackTargetsPlayer" };
const inBattle: Condition = { kind: "triggerRemovalCause", removalCause: "byBattle" };
const attackerSurvives: Condition = { kind: "triggerAttackerSurvivedBattle" };
const deletedByThis = allOf([{ kind: "triggerDeletedIsOpponent" }, { kind: "triggerDeleterIsSelf" }]);
const deletedByThisEffect = allOf([deletedByThis, { kind: "triggerRemovalCause", removalCause: "byEffect" }]);
const byDpLoss = allOf([{ kind: "triggerDeletedByDpZero" }, { kind: "triggerIsFirstDeletedPermanent" }]);

const events: readonly (readonly [RegExp, ReadEvent])[] = [
  [
    /^(?:(?:is|are) )?(?:(?<un>un)?suspends?|(?<turned>un)?suspended)(?<phase> during (?:your unsuspend|(?<main>(?:a|the) main)) phase)?$/,
    (subject, { un, turned, phase, main }) => {
      const isUnsuspension = un ?? turned;
      return phase && !isUnsuspension
        ? undefined
        : watch({
            event: isUnsuspension ? "whenUnsuspended" : "whenSuspended",
            subject,
            ...(phase && { fireCondition: { kind: "phaseIs", phase: main ? "Main" : "Active" } }),
          });
    },
  ],
  [
    /^(?:is|are) suspended by (?:an effect|effects|(?<ours>one of your effects|your effects))$/,
    (subject, { ours }) => {
      const details = { ...(ours && { bySourceController: "mine" as const }) };
      return subject.side === "self"
        ? [{ kind: "SubTrigger", event: "whenEffectSuspends", ...details, actions: [] }]
        : watch({ event: "whenEffectSuspends", subject, ...details });
    },
  ],
  [
    /^(?:is|are) attacked$/,
    (subject) =>
      subject.side === "self" || subject.side === "mine"
        ? watch({
            event: "whenOpponentAttacks",
            subject: { side: "opponent", filter: { kind: ["Digimon"] } },
            fireCondition: { kind: "triggerDefenderMatchesFilter", filter: getSourceFilter(subject) },
          })
        : undefined,
  ],
  [
    /^attacks?(?<player> (?:a player|players|your opponent))?(?: (?:one of )?(?:your opponent's|an opponent's|(?<own>your)) (?<rival>\{cards\}))?(?: ?\(other than (?<except>\{cards\}) ?\))?$/,
    (subject, { player, own, rival, except }) => {
      const [defender] = rival?.filters ?? [];
      const [excluded] = except?.filters ?? [];
      const isOtherSide = (subject.side === "opponent") === Boolean(own);
      if (
        (rival && (player || !isOtherSide || !defender || !isFieldFilter(defender))) ||
        (excluded && !(subject.filter.nameOrTrait && isNameOnlyFilter(excluded)))
      ) {
        return undefined;
      }
      if (own && defender) {
        return watch({
          event: "whenOpponentAttacks",
          subject,
          fireCondition: { kind: "triggerDefenderMatchesFilter", filter: { ...defender, controller: "mine" } },
        });
      }
      return watch({
        event: subject.side === "opponent" ? "whenOpponentAttacks" : "whenAttacking",
        subject: withFilter({ subject, filter: excluded ? { excludeNameOrTrait: excluded.nameOrTrait } : {} }),
        ...(player && { fireCondition: attacksPlayer }),
        ...(defender && {
          fireCondition: { kind: "attackTargetMatchesFilter", filter: { ...defender, controller: "opponent" } },
        }),
      });
    },
  ],
  [
    /^(?:gets? |is |are )linked(?: to (?:an? )?(?<linked>\{cards\}))?$/,
    (subject, { linked }) =>
      watch({ event: "whenLinked", subject, ...(linked && { linkedCardFilter: linked.filters[0] }) }),
  ],
  [
    /^(?:is|gets?|are) blocked$/,
    (subject) => (subject.side === "self" ? watch({ event: "whenBlocked", subject }) : undefined),
  ],
  [/^blocks?$/, (subject) => watch({ event: "whenBlockerActivated", subject })],
  [
    /^activates? <digi-burst>$/,
    (subject) => (subject.side === "mine" ? watch({ event: "onDigiBurstCardDiscarded", subject }) : undefined),
  ],
  [/^wins? a battle$/, (subject) => watch({ event: "whenBattleWon", subject })],
  [
    /^deletes? (?:(?:(?:one of |(?<count>#) (?:of )?)?your opponent's|an opponent's|an?) )?(?<loser>\{cards\}) (?:in|by) battle(?<survivor> and survives)?$/,
    (subject, { count, loser, survivor }) => {
      const loserConditions = readBattleLoser({ loser: loser?.filters[0], isSelf: subject.side === "self" });
      if (
        !loserConditions ||
        subject.side === "any" ||
        subject.side === "opponent" ||
        (count && count.values[0] !== 1)
      ) {
        return undefined;
      }
      const conditions = [...(survivor && subject.side !== "self" ? [attackerSurvives] : []), ...loserConditions];
      const [fireCondition] = conditions.length > 1 ? [allOf(conditions)] : conditions;
      return watch({ event: "whenDeletesInBattle", subject, ...(fireCondition && { fireCondition }) });
    },
  ],
  [
    /^deletes? (?:(?:one|(?<count>#)) of your|an|your) opponent's (?<victim>\{cards\})(?<effect> by (?:an effect|effects?))?$/,
    ({ side, filter }, { count, victim, effect }) => {
      const [deleted] = victim?.filters ?? [];
      const isOwn = side === "self" && Object.keys(filter).length === 1;
      return isOwn && deleted && isFieldFilter(deleted) && (!count || count.values[0] === 1)
        ? watch({
            event: "onDeletionOf",
            subject: { side: "opponent", filter: deleted },
            fireCondition: effect ? deletedByThisEffect : deletedByThis,
          })
        : undefined;
    },
  ],
  [
    /^(?:is|are) deleted(?:(?<zero> by dropping to # dp)|(?<effect> by (?:an effect|effects))|(?<battle> in battle))?$/,
    (subject, { zero, effect, battle }) =>
      subject.side === "self" || (zero && zero.values[0] !== 0)
        ? undefined
        : watch({
            event: "onDeletionOf",
            subject: withFilter({ subject, filter: effect ? { deleteCause: "byEffect" } : {} }),
            ...(zero && { fireCondition: byDpLoss }),
            ...(battle && { fireCondition: inBattle }),
            ...(subject.filter.excludeSelf && { notSimultaneous: true }),
          }),
  ],
  [
    /^(?:is|are) deleted in battle or by (?:having|dropping to) # dp$/,
    (subject, { all }) =>
      subject.side === "self" || all?.values[0] !== 0
        ? undefined
        : watch({
            event: "onDeletionOf",
            subject,
            fireCondition: { kind: "anyOf", conditions: [inBattle, { kind: "triggerDeletedByDpZero" }] },
            ...(subject.filter.excludeSelf && { notSimultaneous: true }),
          }),
  ],
  [
    /^(?:is|are) played(?<stack> from digivolution cards)?(?<effect> by (?:an effect|effects))?$/,
    (subject, { stack, effect }) =>
      subject.side === "self"
        ? undefined
        : watch({
            event: "whenPlayed",
            subject: withFilter({
              subject,
              filter: { ...(stack && { fromDigivolution: true }), ...(effect && { byEffect: true }) },
            }),
          }),
  ],
  [
    /^digivolves?(?: into (?:an? )?(?<same>same-level )?(?<result>\{cards\}))?(?<trash> from trash)?$/,
    (subject, { result, same, trash }) => {
      const [into] = result?.filters ?? [];
      if (
        subject.side === "self" ||
        (into && (subject.side === "any" || !isPlain(subject.filter))) ||
        (same && trash)
      ) {
        return undefined;
      }
      if (subject.filter.kind?.join() === "Tamer") {
        return subject.side === "mine" && isPlain(subject.filter) && !into && !trash
          ? watch({
              event: "whenOneOfYoursDigivolves",
              subject: { side: "mine", filter: { kind: ["Digimon"], digivolutionStackKind: ["Tamer"] } },
              requireDigivolvedFromTamer: true,
            })
          : undefined;
      }
      const isTamerToo = subject.filter.kind?.includes("Tamer");
      return watch({
        event: subject.side === "any" ? "whenAnyDigivolves" : "whenOneOfYoursDigivolves",
        subject: into
          ? { side: subject.side, filter: { ...into, ...(isTamerToo && { kind: subject.filter.kind }) } }
          : subject,
        ...(same && { fireCondition: { kind: "triggerDigivolvedSameLevel" } }),
        ...(trash && { fireCondition: { kind: "digivolvedFromZone", zone: "trash" } }),
      });
    },
  ],
  [
    /^(?:moves?|(?:is|are) moved) from (?:the|their|your) breeding area(?: to (?:the|their|your) battle area)?$/,
    (subject) =>
      subject.side === "mine" || subject.side === "opponent"
        ? watch({
            event: subject.side === "mine" ? "whenMovedFromBreeding" : "whenOpponentMovedFromBreeding",
            subject,
          })
        : undefined,
  ],
  [
    new RegExp(`^leaves? the battle area(?: (?<cause>${causes}))?$`),
    (subject, { cause }) => {
      const { leaveCause } = (cause && printedLeaveCauses[cause.text]) ?? {};
      return subject.side === "self" || (cause && !leaveCause)
        ? undefined
        : watch({ event: "whenLeavesPlay", subject, ...(leaveCause && { leaveCause }) });
    },
  ],
  [
    /^checks? (?:a )?face-up security cards?$/,
    (subject) =>
      subject.side === "self" || subject.side === "mine"
        ? watch({ event: "whenCheckedFaceUpSecurity", subject })
        : undefined,
  ],
  [
    /^(?:'s)? ?attack targets? (?:is |are )?(?:changes?|changed|switched)$/,
    (subject) => watch({ event: "whenAttackTargetSwitched", subject }),
  ],
  [
    new RegExp(`^would (?<event>leave (?:the )?battle area|be deleted)(?: (?<cause>${causes}))?$`),
    (subject, { event, cause }) =>
      subject.side === "self" || subject.side === "mine"
        ? [
            {
              kind: "Replacement",
              event: event?.text === "be deleted" ? "wouldBeDeleted" : "wouldLeavePlay",
              sourceFilter: getSourceFilter(subject),
              ...(cause && printedLeaveCauses[cause.text]),
              actions: [],
            },
          ]
        : undefined,
  ],
  [
    /^(?:is|are) returned to hand$/,
    ({ side, filter }) =>
      side === "mine" && filter.kind?.join() === "Tamer"
        ? watch({
            event: "whenEffectAddsToHand",
            subject: { side, filter: { ...filter, zone: "battleArea" } },
          })
        : undefined,
  ],
  [
    /^would be deleted or returned to hand or (?:the |your )?deck$/,
    (subject) =>
      subject.side === "self"
        ? [
            { kind: "Replacement", event: "wouldBeDeleted", sourceFilter: getSourceFilter(subject), actions: [] },
            {
              kind: "SubTrigger",
              event: "wouldBeReturned",
              sourceFilter: { ...getSourceFilter(subject), returnDestination: ["hand", "deck"] },
              actions: [],
            },
          ]
        : undefined,
  ],
  [
    /^(?:would be deleted or returned to hand or (?:the |your )?deck by an effect|an effect would delete it or return it to hand or (?:the |your )?deck)$/,
    (subject) =>
      subject.side === "self"
        ? [
            {
              kind: "Replacement",
              event: "wouldLeavePlay",
              sourceFilter: getSourceFilter(subject),
              leaveCause: "byEffect",
              leaveDestinations: ["trash", "hand", "deck"],
              actions: [],
            },
          ]
        : undefined,
  ],
  [
    /^would be returned to hands? or (?:the |your )?decks?$/,
    (subject) =>
      watch({
        event: "wouldBeReturned",
        subject: withFilter({ subject, filter: { returnDestination: ["hand", "deck"] } }),
      }),
  ],
  [
    /^effects? places? cards? under (?:it|them)$/,
    (subject) =>
      watch({ event: "onAddDigivolutionCards", subject: withFilter({ subject, filter: { byEffect: true } }) }),
  ],
  [
    /^their security stack is removed from$/,
    ({ side }) =>
      side === "opponent"
        ? [{ kind: "SubTrigger", event: "whenSecurityRemoved", sourceFilter: { controller: side }, actions: [] }]
        : undefined,
  ],
  [
    /^(?<xros>with (?:a )?digixros requirements? )?would be played(?<hand> from hand)?$/,
    (subject, { xros, hand }) =>
      subject.side === "mine" || subject.side === "any"
        ? [
            {
              kind: "Replacement",
              event: "wouldBePlayed",
              sourceFilter: {
                ...subject.filter,
                controller: "mine",
                ...(xros && { hasDigiXrosRequirement: true }),
                ...(hand && { zone: "hand" }),
              },
              actions: [],
            },
          ]
        : undefined,
  ],
];

const eitherEvent: ReadEvent = (subject, { first, second }) => {
  const known = first && readEvent({ subject, verb: first });
  const [auxiliary] = /^(?:is|are)\b/.exec(first?.text ?? "") ?? [];
  const other =
    known &&
    second &&
    (readEvent({ subject, verb: second }) ??
      (auxiliary && readEvent({ subject, verb: { ...second, text: `${auxiliary} ${second.text}` } })));
  return known && other ? [...known, ...other] : undefined;
};

export function readFieldEvent(clause: FoldedClause): Watcher[] | undefined {
  const { first, second, verb } = matchFoldedClause({ clause, pattern: eitherSide }) ?? {};
  if (first && second && verb) {
    const known =
      isRival(first) === isRival(second)
        ? []
        : [first, second].map((cards) => readFieldEvent(joinClauses(cards, verb)));
    return known[0] && known[1] ? [...known[0], ...known[1]] : undefined;
  }
  for (const [side, pattern] of subjects) {
    const printed = matchFoldedClause({ clause, pattern });
    const subject = printed && readSubject({ side, printed });
    const found = subject && printed.verb && readEvent({ subject, verb: trimVerb(printed.verb) });
    if (found) {
      return found;
    }
  }
  return undefined;
}

function readSubject({ side, printed }: { side: Side; printed: PrintedGroups }): Subject | undefined {
  if (side === "self") {
    const look = printed.look ?? printed.owned;
    const nameOrTrait = readCardLook(look);
    return look && !nameOrTrait
      ? undefined
      : { side, filter: { isSelfRef: true, ...(nameOrTrait && { nameOrTrait }) } };
  }
  const filter = getEitherCards(printed.cards);
  const isPlayed = printed.verb && playing.test(printed.verb.text);
  if (!filter || !(isFieldFilter(filter) || (isPlayed && isPlayableFilter(filter)))) {
    return undefined;
  }
  const held = getHeldCards(printed.held);
  if (printed.held && !held) {
    return undefined;
  }
  const cards: Filter = {
    ...filter,
    ...(printed.other && { excludeSelf: true }),
    ...(printed.fewer && { digivolutionCardsCompareToSource: "lte" }),
    ...held,
  };
  const { excludeSelf, ...digimon } = cards;
  return {
    side,
    filter: printed.tokens ? { ...(excludeSelf && { excludeSelf }), or: [{ isToken: true }, digimon] } : cards,
  };
}

function trimVerb(verb: FoldedClause): FoldedClause {
  return { ...verb, text: verb.text.trim() };
}

function readEvent({ subject, verb }: { subject: Subject; verb: FoldedClause }): Watcher[] | undefined {
  for (const [pattern, read] of [...events, [/^(?<first>[^,]+?) or (?<second>.+)$/, eitherEvent] as const]) {
    const groups = matchFoldedClause({ clause: verb, pattern });
    const found = groups && read(subject, groups);
    if (found) {
      return found;
    }
  }
  return undefined;
}

type WatchParams = { event: SubTriggerEvent; subject: Subject } & Partial<SubTriggerAction>;

function watch({ event, subject, ...details }: WatchParams): SubTriggerAction[] {
  return [{ kind: "SubTrigger", event, sourceFilter: getSourceFilter(subject), ...details, actions: [] }];
}

function getSourceFilter({ side, filter }: Subject): Filter {
  return side === "self" ? filter : { ...filter, controller: side };
}

function withFilter({ subject, filter }: { subject: Subject; filter: Filter }): Subject {
  return { ...subject, filter: { ...subject.filter, ...filter } };
}

function isPlain(filter: Filter): boolean {
  return Object.keys(filter).join() === "kind";
}

function allOf(conditions: Condition[]): Condition {
  return { kind: "allOf", conditions };
}

function isRival(cards: FoldedClause): boolean {
  return cards.text.includes("opponent's");
}

function joinClauses(first: FoldedClause, last: FoldedClause): FoldedClause {
  return {
    text: first.text + last.text,
    values: [...first.values, ...last.values],
    filters: [...first.filters, ...last.filters],
  };
}

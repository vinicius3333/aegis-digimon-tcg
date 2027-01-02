import type { SubTriggerAction, SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getEitherCards } from "#api/customCards/suggestion/printed/getEitherCards";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isLookOnlyFilter } from "#api/customCards/suggestion/printed/isLookOnlyFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const effects = "(?:an effects?|effects)";
const byEffects = `(?:by|with|from|through|due to) ${effects}`;
const chosen = String.raw`(?:(?<own>(?:any of |one of )?your)|(?<rival>(?:any of |one of )?(?:your opponent's|an opponent's))|(?<other>another)|an?|any)? ?(?<tokens>tokens or (?:an? )?)?(?<cards>\{cards\}(?: or (?:an? )?\{cards\})?)`;

const forms: readonly PrintedForm<SubTriggerAction>[] = [
  [
    new RegExp(`^${effects} plays? ${chosen}$`),
    (groups) => watchChosen({ event: "whenPlayed", groups, filter: { byEffect: true } }),
  ],
  [
    new RegExp(`^${effects} deletes? ${chosen}$`),
    (groups) => watchChosen({ event: "onDeletionOf", groups, filter: { deleteCause: "byEffect" } }),
  ],
  [new RegExp(`^${effects} suspends? this (?:digimon|tamer)$`), () => watch({ event: "whenEffectSuspends" })],
  [new RegExp(`^${effects} suspends? ${chosen}$`), (groups) => watchChosen({ event: "whenEffectSuspends", groups })],
  [
    new RegExp(`^${chosen} (?:is|are) suspended (?:by|with|for|due to) (?:an? )?<alliance>(?: effects?)?$`),
    (groups) => {
      const watcher = watchChosen({ event: "whenEffectSuspends", groups });
      return watcher && { ...watcher, bySourceKeyword: "Alliance" };
    },
  ],
  [
    new RegExp(`^(?:one of your effects|your effects) suspends? ${chosen}$`),
    (groups) => {
      const watcher = watchChosen({ event: "whenEffectSuspends", groups });
      return watcher && { ...watcher, bySourceController: "mine" };
    },
  ],
  [
    /^you use <blocker> to suspend one of your (?<cards>\{cards\})$/,
    ({ cards }) => watchChosen({ event: "whenBlockerActivated", groups: { cards, own: cards } }),
  ],
  [
    /^this card is trashed due to activating this digimon's <digi-burst(?: #)?>$/,
    () => watch({ event: "onDigiBurstCardDiscarded", sourceFilter: { isSelfRef: true } }),
  ],
  [
    /^(?<cards>\{cards\}) in the battle area (?:is|are) trashed$/,
    ({ cards }) =>
      JSON.stringify(cards?.filters[0]) === '{"kind":["Option"]}'
        ? watch({ event: "whenOptionInBattleAreaTrashed" })
        : undefined,
  ],
  [
    /^(?:one of )?your effects? trash(?:es)? (?:a card|cards) from hand$/,
    () => ({
      kind: "SubTrigger",
      event: "whenHandTrashed",
      fireCondition: {
        kind: "allOf",
        conditions: [{ kind: "triggerHandTrashedSeat", seat: "mine" }, { kind: "triggerByYourEffect" }],
      },
      actions: [],
    }),
  ],
  [/^your effects add to decks$/, () => watch({ event: "whenEffectAddsToDeck" })],
  [
    new RegExp(String.raw`^(?:${effects}|one of your (?<cards>\{cards\})'s effects) adds? (?:a card|cards) to hand$`),
    ({ cards }) => {
      return cards && !isPlainDigimon(cards.filters[0])
        ? undefined
        : {
            kind: "SubTrigger",
            event: "whenEffectAddsToHand",
            ...(cards && { fireCondition: { kind: "triggerByYourDigimonEffect" } }),
            actions: [],
          };
    },
  ],
  [
    new RegExp(
      `^(?:${effects} adds? (?:(?:a card|cards) )?to your opponent's hand|(?:a card is|cards are) added to your opponent's hand by ${effects})$`,
    ),
    () => watch({ event: "whenEffectAddsToOpponentHand" }),
  ],
  [
    new RegExp(
      String.raw`^${effects} trash(?:es)? (?:any of )?(?:(?<self>this (?:digimon|tamer)'s)|your (?<cards>\{cards\})'s?) link cards$`,
    ),
    ({ self, cards }) => {
      const [holder] = cards?.filters ?? [];
      return self || (holder && isFieldFilter(holder))
        ? watch({
            event: "whenLinkTrashed",
            sourceFilter: self ? { isSelfRef: true } : { ...holder, controller: "mine" },
          })
        : undefined;
    },
  ],
  [
    /^(?:(?:you|(?<rival>(?:your|an) opponent)|(?<either>a player|you or your opponent)) uses?|(?<used>an?)) ?(?:an? )?(?<cards>\{cards\})(?<passive> is used)?(?<least> with (?:a|an) (?:use |memory )?cost of # or more)?$/,
    ({ rival, either, used, cards, passive, least }) => {
      const value = getPrintedCount(least);
      const [option] = cards?.filters ?? [];
      const isAny = either ?? used;
      return Boolean(used) === Boolean(passive) &&
        option?.kind?.join() === "Option" &&
        !(isAny && Object.keys(option).length > 1) &&
        (!least || value !== undefined)
        ? {
            kind: "SubTrigger",
            event: "whenOptionUsed",
            ...(!isAny && { sourceFilter: { ...option, controller: rival ? "opponent" : "mine" } }),
            ...(value !== undefined && { fireCondition: { kind: "triggerOptionCostAtLeast", value } }),
            actions: [],
          }
        : undefined;
    },
  ],
  [
    /^(?:your (?<rival>opponent's )?deck is trashed from|(?:a card|cards) in your (?<other>opponent's )?deck (?:is|are) trashed|effects trash(?:es)? cards from your deck|(?:a card is|cards are) trashed from your (?<milled>opponent's )?deck)$/,
    ({ rival, other, milled }) =>
      watch({
        event: "onDiscardLibrary",
        sourceFilter: { controller: rival || other || milled ? "opponent" : "mine" },
      }),
  ],
  [
    /^(?:an |the )?attack targets? (?:is |are )?(?:changes?|changed|switched)$/,
    () => watch({ event: "whenAttackTargetSwitched" }),
  ],
  [
    /^you hatch(?: (?:an? )?(?<egg>\{cards\}))?(?: in the breeding area)?$/,
    ({ egg }) =>
      egg && JSON.stringify(egg.filters[0]) !== '{"kind":["DigiEgg"]}'
        ? undefined
        : watch({ event: "whenHatch", sourceFilter: { controller: "mine" } }),
  ],
  [
    /^(?:(?:(?<any>hands are)|your opponent's hand is) trashed from|(?:a card is|cards are) trashed from your opponent's hand)$/,
    ({ any }) => ({
      kind: "SubTrigger",
      event: "whenHandTrashed",
      fireCondition: { kind: "triggerHandTrashedSeat", seat: any ? "any" : "opponent" },
      actions: [],
    }),
  ],
  [
    /^(?:an? )?(?<cards>\{cards\}) (?:is|are) trashed from hand$/,
    ({ cards }) => {
      const look = cards?.filters[0];
      return isLookOnlyFilter(look) ? watch({ event: "whenTrashedFromHand", sourceFilter: look }) : undefined;
    },
  ],
  [
    /^(?:a card is|cards are) returned from trash to (?:your )?deck$/,
    () => watch({ event: "whenCardReturnsFromTrashToDeck" }),
  ],
  [
    new RegExp(`^${chosen} (?:returns?|(?:is|are) returned) to hand$`),
    (groups) =>
      isPlainDigimon({ ...groups.cards?.filters[0], excludeSelf: undefined })
        ? watchChosen({ event: "whenDigimonReturnsToHand", groups })
        : undefined,
  ],
  [/^your opponent draws (?:a card|cards)$/, () => watch({ event: "whenOpponentDraws" })],
  [
    new RegExp(`^(?:you|(?<rival>your opponent)) draws? (?:a card|cards|# cards?) ${byEffects}$`),
    ({ rival }) => watchPlayer({ event: "whenEffectDraws", rival }),
  ],
  [
    new RegExp(`^(?:you|(?<rival>your opponent)) gains? memory ${byEffects}$`),
    ({ rival }) => watchPlayer({ event: "whenEffectGainsMemory", rival }),
  ],
];

const doubleForms: readonly PrintedForm<SubTriggerAction[]>[] = [
  [
    new RegExp(`^${effects} (?<played>plays? or )?digivolves? ${chosen}$`),
    (groups) => {
      const filter = { byEffect: true };
      const played = groups.played && watchChosen({ event: "whenPlayed", groups, filter });
      const digivolved = watchChosen({
        event: groups.own || groups.rival ? "whenOneOfYoursDigivolves" : "whenAnyDigivolves",
        groups,
        filter,
      });
      return !digivolved?.sourceFilter?.kind?.includes("Digimon") || (groups.played && !played)
        ? undefined
        : [...(played ? [played] : []), digivolved];
    },
  ],
  [
    new RegExp(`^${effects} adds? (?:a card|cards) to your or your opponent's hand$`),
    () => [watch({ event: "whenEffectAddsToHand" }), watch({ event: "whenEffectAddsToOpponentHand" })],
  ],
];

export function readEffectEvent(clause: FoldedClause): SubTriggerAction[] | undefined {
  const single = readFirstMatch({ clause, forms });
  return single ? [single] : readFirstMatch({ clause, forms: doubleForms });
}

function isPlainDigimon(filter: Filter | undefined): boolean {
  return JSON.stringify(filter) === '{"kind":["Digimon"]}';
}

function watch({ event, sourceFilter }: { event: SubTriggerEvent; sourceFilter?: Filter }): SubTriggerAction {
  return { kind: "SubTrigger", event, ...(sourceFilter && { sourceFilter }), actions: [] };
}

function watchPlayer({ event, rival }: { event: SubTriggerEvent; rival?: FoldedClause }): SubTriggerAction {
  return watch({ event, sourceFilter: { controller: rival ? "opponent" : "mine" } });
}

type ChosenParams = { event: SubTriggerEvent; groups: Record<string, FoldedClause | undefined>; filter?: Filter };

function watchChosen({ event, groups, filter }: ChosenParams): SubTriggerAction | undefined {
  const { own, rival, other, tokens, cards } = groups;
  const described = getEitherCards(cards);
  const subject = tokens && described ? { or: [{ isToken: true }, described] } : described;
  if (!described || !subject || !isFieldFilter(described)) {
    return undefined;
  }
  const controller = own ? "mine" : rival ? "opponent" : "any";
  return watch({
    event,
    sourceFilter: { ...subject, ...(other && { excludeSelf: true }), ...filter, controller },
  });
}

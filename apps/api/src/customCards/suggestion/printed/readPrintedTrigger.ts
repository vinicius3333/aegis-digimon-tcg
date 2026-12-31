import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import type { SubTriggerAction, SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { printedLeaveCauses } from "#api/customCards/suggestion/printed/printedLeaveCauses";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

type Watcher = SubTriggerAction | ReplacementAction;

const own = "(?:any of your|one of your|your)";
const rival = "(?:any of your opponent's|one of your opponent's|your opponent's|an opponent's)";
const selfEvents: Readonly<Record<string, SubTriggerEvent>> = {
  "gets linked": "whenLinked",
  "is linked": "whenLinked",
  suspends: "whenSuspended",
  unsuspends: "whenUnsuspended",
  attacks: "whenAttacking",
  "is blocked": "whenBlocked",
  "gets blocked": "whenBlocked",
  "wins a battle": "whenBattleWon",
  "deletes your opponent's digimon in battle": "whenDeletesInBattle",
  "deletes an opponent's digimon in battle": "whenDeletesInBattle",
};

const forms: readonly PrintedForm<Watcher>[] = [
  [
    new RegExp(`^this digimon (?<event>${Object.keys(selfEvents).join("|")})$`),
    ({ event }) => watch({ event: selfEvents[event?.text ?? ""], sourceFilter: { isSelfRef: true } }),
  ],
  [
    new RegExp(`^${own} (?<cards>\\{cards\\}) attacks?$`),
    ({ cards }) => watchField({ event: "whenAttacking", cards, controller: "mine" }),
  ],
  [
    new RegExp(`^${rival} (?<cards>\\{cards\\}) attacks?$`),
    ({ cards }) => watchField({ event: "whenOpponentAttacks", cards, controller: "opponent" }),
  ],
  [
    /^(?:a|any) (?<cards>\{cards\}) (?:is|are) deleted$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) ? watch({ event: "onDeletionOf", sourceFilter: filter }) : undefined;
    },
  ],
  [
    new RegExp(`^${rival} (?<cards>\\{cards\\}) (?:is|are) deleted$`),
    ({ cards }) => watchField({ event: "onDeletionOf", cards, controller: "opponent" }),
  ],
  [
    new RegExp(
      `^(?:you play (?:a )?(?<cards>\\{cards\\})|${own} (?<moved>\\{cards\\}) (?:is|are) played)(?<effect> by (?:an effect|effects))?$`,
    ),
    ({ cards, moved, effect }) => {
      const watcher = watchField({ event: "whenPlayed", cards: cards ?? moved, controller: "mine" });
      return watcher && effect ? { ...watcher, sourceFilter: { ...watcher.sourceFilter, byEffect: true } } : watcher;
    },
  ],
  [
    new RegExp(
      `^(?:(?:your|an) opponent plays (?:a )?(?<cards>\\{cards\\})|${rival} (?<moved>\\{cards\\}) (?:is|are) played)$`,
    ),
    ({ cards, moved }) => watchField({ event: "whenPlayed", cards: cards ?? moved, controller: "opponent" }),
  ],
  [
    new RegExp(`^(?:${rival} )(?<cards>\\{cards\\}) (?<un>un)?suspends?$`),
    ({ cards, un }) => watchField({ event: un ? "whenUnsuspended" : "whenSuspended", cards, controller: "opponent" }),
  ],
  [
    new RegExp(`^${own} digimon digivolves? into (?:a )?(?<cards>\\{cards\\})$`),
    ({ cards }) => watchField({ event: "whenOneOfYoursDigivolves", cards, controller: "mine" }),
  ],
  [
    /^(?:your security stack is removed from|(?:a card is|cards are) removed from your security stack)$/,
    () => watch({ event: "whenSecurityRemoved", sourceFilter: { controller: "mine" } }),
  ],
  [
    /^(?:your opponent's security stack is removed from|(?:a card is|cards are) removed from your opponent's security stack)$/,
    () => watch({ event: "whenSecurityRemoved", sourceFilter: { controller: "opponent" } }),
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
    new RegExp(
      `^this digimon would (?<event>leave the battle area|be deleted)(?: (?<cause>${Object.keys(printedLeaveCauses).join("|")}))?$`,
    ),
    ({ event, cause }) => ({
      kind: "Replacement",
      event: event?.text === "be deleted" ? "wouldBeDeleted" : "wouldLeavePlay",
      sourceFilter: { isSelfRef: true },
      ...(cause && { leaveCause: printedLeaveCauses[cause.text] }),
      actions: [],
    }),
  ],
  [
    /^this digimon attacks (?:a player|your opponent)$/,
    () => ({
      kind: "SubTrigger",
      event: "whenAttacking",
      sourceFilter: { isSelfRef: true },
      fireCondition: { kind: "attackTargetsPlayer" },
      actions: [],
    }),
  ],
  [
    /^(?:a digivolution card is|digivolution cards are) trashed (?:from (?:under )?this digimon|from this digimon's digivolution cards)$/,
    () => watch({ event: "whenDigivolutionTrashed", sourceFilter: { isSelfRef: true } }),
  ],
  [
    /^you would play (?:a )?(?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return (
        filter && {
          kind: "Replacement",
          event: "wouldBePlayed",
          sourceFilter: { ...filter, controllerDefault: "mine" },
          actions: [],
        }
      );
    },
  ],
  [
    new RegExp(
      `^(?:(?<self>this digimon)|${own} (?<cards>\\{cards\\})) would digivolve into (?:a )?(?<into>\\{cards\\})$`,
    ),
    ({ self, cards, into }) => {
      const [filter] = cards?.filters ?? [];
      const [result] = into?.filters ?? [];
      const isReadable = self || (filter && isFieldFilter(filter));
      return result && isReadable
        ? {
            kind: "Replacement",
            event: "wouldDigivolve",
            sourceFilter: self ? { isSelfRef: true } : { ...filter, controller: "mine" },
            into: { ...result, controllerDefault: "mine" },
            actions: [],
          }
        : undefined;
    },
  ],
];

export function readPrintedTrigger(clause: FoldedClause): Watcher | undefined {
  return readFirstMatch({ clause, forms });
}

type WatchParams = { event: SubTriggerEvent | undefined; sourceFilter: Filter };

function watch({ event, sourceFilter }: WatchParams): SubTriggerAction | undefined {
  return event && { kind: "SubTrigger", event, sourceFilter, actions: [] };
}

type FieldParams = {
  event: SubTriggerEvent;
  cards: FoldedClause | undefined;
  controller: "mine" | "opponent";
};

function watchField({ event, cards, controller }: FieldParams): SubTriggerAction | undefined {
  const [filter] = cards?.filters ?? [];
  return filter && isFieldFilter(filter) ? watch({ event, sourceFilter: { ...filter, controller } }) : undefined;
}

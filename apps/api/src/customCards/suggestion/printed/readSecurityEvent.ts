import type { SubTriggerAction, SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isLookOnlyFilter } from "#api/customCards/suggestion/printed/isLookOnlyFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const stack = "(?<seat>your opponent's|an opponent's|your|a player's|a) security(?: stack)?";
const cards = "(?:a card is|cards are)";
const added: Readonly<Record<"any" | "mine" | "opponent", readonly Condition[]>> = {
  any: [],
  mine: [{ kind: "triggerSecurityIsYours" }],
  opponent: [{ kind: "triggerSecurityIsOpponents" }],
};

const forms: readonly PrintedForm<SubTriggerAction>[] = [
  [new RegExp(`^${cards} removed from ${stack}$`), ({ seat }) => watchSeat({ event: "whenSecurityRemoved", seat })],
  [
    /^(?:(?:one|any) of )?(?:(?<seat>your opponent's|your|a|any) )?security cards? (?:is|are) removed$/,
    ({ seat }) => watchSeat({ event: "whenSecurityRemoved", seat }),
  ],
  [
    /^(?:a card is|cards are) removed from security$/,
    () => watchSeat({ event: "whenSecurityRemoved", seat: undefined }),
  ],
  [
    new RegExp(`^${stack} is (?:removed from|reduced)$`),
    ({ seat }) => watchSeat({ event: "whenSecurityRemoved", seat }),
  ],
  [
    new RegExp(`^(?:an effect|effects) removes? (?:a card|cards) from ${stack}$`),
    ({ seat }) => ({
      kind: "SubTrigger",
      event: "whenEffectRemovesFromSecurity",
      fireCondition: { kind: "triggerRemovedSecuritySeat", seat: getSeat(seat) },
      actions: [],
    }),
  ],
  [
    new RegExp(`^${cards} trashed from ${stack}(?<effect> by (?:an effect|effects))?$`),
    ({ seat, effect }) => (effect ? watchEffectTrash(seat) : watchSeat({ event: "whenCardTrashedFromSecurity", seat })),
  ],
  [new RegExp(`^${cards} added to ${stack}$`), ({ seat }) => watchAdded(added[getSeat(seat)])],
  [new RegExp(`^${stack} is added to$`), ({ seat }) => watchAdded(added[getSeat(seat)])],
  [
    /^(?:cards are placed face-? ?up in|face-up (?:cards|(?<look>\{cards\})) are (?:placed in|added to)) your security(?: stack)?$/,
    ({ look }) => {
      const filter = look?.filters[0];
      return filter && !isLookOnlyFilter(filter)
        ? undefined
        : watchAdded([...added.mine, { kind: "triggerAddedSecurityHasTrait", ...(filter && { filter }) }]);
    },
  ],
  [
    /^your opponent's face-up security cards increase$/,
    () => ({ kind: "SubTrigger", event: "whenFaceUpCardsAddedToOpponentSecurity", actions: [] }),
  ],
];

export function readSecurityEvent(clause: FoldedClause): SubTriggerAction | undefined {
  return readFirstMatch({ clause, forms });
}

function getSeat(seat: FoldedClause | undefined): "any" | "mine" | "opponent" {
  if (seat?.text.endsWith("opponent's")) {
    return "opponent";
  }
  return seat?.text === "your" ? "mine" : "any";
}

function watchEffectTrash(seat: FoldedClause | undefined): SubTriggerAction | undefined {
  return getSeat(seat) === "mine"
    ? { kind: "SubTrigger", event: "whenEffectTrashesFromSecurity", actions: [] }
    : undefined;
}

function watchSeat({ event, seat }: { event: SubTriggerEvent; seat: FoldedClause | undefined }): SubTriggerAction {
  const sourceFilter: Filter = { controller: getSeat(seat) };
  return { kind: "SubTrigger", event, sourceFilter, actions: [] };
}

function watchAdded(conditions: readonly Condition[]): SubTriggerAction {
  const [first, ...others] = conditions;
  const fireCondition = first && others.length > 0 ? { kind: "allOf" as const, conditions: [...conditions] } : first;
  return { kind: "SubTrigger", event: "whenAddSecurity", ...(fireCondition && { fireCondition }), actions: [] };
}

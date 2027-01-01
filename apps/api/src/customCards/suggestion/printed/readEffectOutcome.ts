import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { movedOutcomeForms } from "#api/customCards/suggestion/printed/movedOutcomeForms";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

export type EffectOutcome = {
  condition: Condition;
  kinds: readonly Action["kind"][];
  seat?: "mine" | "opponent";
  bindResultAs?: string;
};
type OutcomeParams = { verb: string | undefined; cards?: FoldedClause; isRival: boolean };

const trashedCard = "trashedCard";
const kindsByVerb: Readonly<Record<string, readonly Action["kind"][]>> = {
  delete: ["Delete", "DeleteUntilCount"],
  digivolve: ["Digivolve", "DnaDigivolve"],
  flip: ["SecurityManipulation"],
  place: ["PlaceUnder", "RevealAdd", "SecurityManipulation"],
  play: ["PlayWithoutCost", "RevealAdd"],
  return: ["Return"],
  suspend: ["Suspend"],
  trash: ["SecurityManipulation", "Trash", "TrashDigivolution"],
  unsuspend: ["Unsuspend"],
};
const undoneKinds: Readonly<Record<string, Condition["kind"]>> = {
  delete: "ifThisEffectDidNotDelete",
  suspend: "ifThisEffectDidNotSuspend",
};
const anyChange: readonly Action["kind"][] = [
  ...new Set(Object.values(kindsByVerb).flat()),
  "Draw",
  "UseOptionWithoutCost",
];
const printedKeys: ReadonlySet<string> = new Set(["colors", "kind", "nameOrTrait"]);
const changed = String.raw`(?: (?:a card|(?:a|any|(?<rival>(?:an|your) opponent's)) (?<cards>\{cards\})))?`;

const forms: readonly PrintedForm<EffectOutcome>[] = [
  [
    new RegExp(
      `^(?:this effect|this|your opponent) (?:didn't|did not) (?:have them )?(?<verb>delete|flip|place|play|return|suspend|trash|unsuspend)${changed}(?: with this effect)?$`,
    ),
    ({ verb, cards, rival }) => getUndone({ verb: verb?.text, cards, isRival: rival !== undefined }),
  ],
  [
    /^no (?<rival>opponent's )?(?<cards>\{cards\}) (?:was|is) (?<verb>deleted|returned|suspended) by this effect$/,
    ({ verb, cards, rival }) => getUndone({ verb: verb?.text, cards, isRival: rival !== undefined }),
  ],
  [
    /^an opponent's (?<cards>\{cards\}) (?:wasn't|isn't) (?<verb>deleted|returned|suspended) by this effect$/,
    ({ verb, cards }) => getUndone({ verb: verb?.text, cards, isRival: true }),
  ],
  [
    new RegExp(
      `^this effect (?<verb>deleted|digivolved|flipped|placed|played|returned|suspended|trashed|unsuspended)${changed}$`,
    ),
    ({ verb, cards, rival }) => getDone({ verb: verb?.text, cards, isRival: rival !== undefined }),
  ],
  [/^this effect dna digivolved$/, () => ({ condition: { kind: "ifThisEffectDigivolved" }, kinds: ["DnaDigivolve"] })],
  [
    /^(?:it|that digimon) (?:does|did|digivolved)$/,
    () => ({ condition: { kind: "ifThisEffectDigivolved" }, kinds: ["Digivolve"] }),
  ],
  [
    /^you (?:don't|do not|didn't|did not) use (?:an? )?(?<cards>\{cards\}) with this effect$/,
    ({ cards }) =>
      cards?.filters[0]?.kind?.join() === "Option"
        ? { condition: { kind: "ifThisEffectDidNotAct" }, kinds: ["RevealAdd", "UseOptionWithoutCost"] }
        : undefined,
  ],
  [
    /^you used? an? (?:card|(?<cards>\{cards\})) with this effect$/,
    ({ cards }) =>
      (cards?.filters[0]?.kind ?? ["Option"]).join() === "Option"
        ? { condition: { kind: "ifThisEffectActed" }, kinds: ["UseOptionWithoutCost"] }
        : undefined,
  ],
  [
    /^an? (?:card|(?<rival>opponent's )?(?<cards>\{cards\})) (?:was|is) (?<verb>deleted|placed|played|returned|suspended|trashed|unsuspended) by this effect$/,
    ({ verb, cards, rival }) => getDone({ verb: verb?.text, cards, isRival: rival !== undefined }),
  ],
  [
    /^you played(?: (?:it|an? (?:card|\{cards\})))?(?: with this effect)?$/,
    () => ({
      condition: { kind: "ifThisEffectActed" },
      kinds: ["PlayWithoutCost"],
      bindResultAs: ComparedCard.PLAYED.value,
    }),
  ],
  [
    /^this(?: effect)? activated (?:any|an) effects?$/,
    () => ({ condition: { kind: "ifThisEffectActed" }, kinds: ["ReactivateEffect"] }),
  ],
  ...movedOutcomeForms,
  [/^digivolved by this effect$/, () => getDone({ verb: "digivolve", isRival: false })],
  [
    /^(?:you (?:do|did)|(?:you|this effect) added(?: a card| cards?)?(?: to (?:(?:a|the|your) )?hand)?)$/,
    () => ({ condition: { kind: "ifThisEffectActed" }, kinds: anyChange }),
  ],
  [
    /^you (?:don't|do not|didn't|did not)$/,
    () => ({
      condition: { kind: "ifThisEffectDidNotAct" },
      kinds: anyChange.filter((kind) => kind !== "Delete" && kind !== "Suspend"),
    }),
  ],
  [
    /^this effect suspend(?:ed|s) your \{cards\}$/,
    () => ({ condition: { kind: "lastSuspendedIsMine" }, kinds: ["Suspend"] }),
  ],
  [
    /^this effect deleted one of your (?<cards>\{cards\})$/,
    ({ cards }) => {
      const filter = getPrintedFilter(cards);
      return (
        filter && {
          condition: { kind: "lastDeletedMatchesFilter", filter: { ...filter, controller: "mine" } },
          kinds: ["Delete"],
          seat: "mine",
        }
      );
    },
  ],
  [
    /^(?:this effect trashed|you trash(?:ed)?) an? (?<cards>\{cards\})(?: (?:by|with) this effect)?$/,
    ({ cards }) => {
      const filter = getPrintedFilter(cards);
      return (
        filter && {
          condition: { kind: "bindingContains", ref: trashedCard, filter },
          kinds: ["Trash"],
          bindResultAs: trashedCard,
        }
      );
    },
  ],
];

export function readEffectOutcome(clause: FoldedClause): EffectOutcome | undefined {
  return readFirstMatch({ clause, forms });
}

function getUndone({ verb = "", ...stated }: OutcomeParams): EffectOutcome | undefined {
  return getOutcome({
    ...stated,
    verb,
    condition: { kind: undoneKinds[getBaseVerb(verb)] ?? "ifThisEffectDidNotAct" },
  });
}

function getDone({ verb = "", ...stated }: OutcomeParams): EffectOutcome | undefined {
  const isDigivolution = getBaseVerb(verb) === "digivolve";
  return getOutcome({
    ...stated,
    verb,
    condition: { kind: isDigivolution ? "ifThisEffectDigivolved" : "ifThisEffectActed" },
  });
}

type StatedParams = OutcomeParams & { verb: string; condition: Condition };

function getOutcome({ verb, cards, isRival, condition }: StatedParams): EffectOutcome | undefined {
  const isAnyCard = Object.keys(cards?.filters[0] ?? {}).every((key) => key === "kind");
  return isAnyCard
    ? { condition, kinds: kindsByVerb[getBaseVerb(verb)] ?? [], ...(isRival && { seat: "opponent" }) }
    : undefined;
}

function getBaseVerb(verb: string): string {
  return Object.keys(kindsByVerb).find((base) => verb.startsWith(base)) ?? "";
}

function getPrintedFilter(cards: FoldedClause | undefined): Filter | undefined {
  const [filter] = cards?.filters ?? [];
  return filter && Object.keys(filter).every((key) => printedKeys.has(key)) ? filter : undefined;
}

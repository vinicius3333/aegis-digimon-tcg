import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";

type Attribute = NonNullable<Filter["relativeTo"]>["attr"];
type Params = { attribute: string; limit: string; reference: string };

const lowerLimit = /^(?:fewer|less|lower)$/;
const ownAttribute = /^the (levels?|dp|play cost) of |'s (levels?|dp|(?:play|use) cost|digivolution cards)$/;
const countedCards = /^the (?:number of |total )|digivolution cards$|\bmemory$/;
const eitherSecurity = /^the number of cards in your or (?:their|your opponent's) security stacks?$/;
const cards: readonly (readonly [RegExp, ComparedCard])[] = [
  [/^(?:that|the chosen|your chosen) digimon$|^it$/, ComparedCard.CHOSEN.value],
  [
    /^the played digimon$|^the digimon (?:you played|this effect played|played (?:by|with) this effect)$/,
    ComparedCard.PLAYED.value,
  ],
  [/^the trashed (?:card|digimon)$/, ComparedCard.TRASHED.value],
  [/^(?:that card|the (?:returned|placed) (?:card|digimon))$/, ComparedCard.MOVED.value],
];

export function getComparedLook({ attribute, limit, reference }: Params): Filter | undefined {
  const attr = getAttribute(attribute);
  const op = lowerLimit.test(limit) ? "lte" : "gte";
  const [, before, after] = ownAttribute.exec(reference) ?? [];
  const named = before ?? after;
  if (attr !== "digivolutionCount" && countedCards.test(reference)) {
    return getCountedLook({ attr, op, reference });
  }
  if (named && getAttribute(named) !== attr) {
    return undefined;
  }
  const card = getNamedCard(reference);
  if (card === "this digimon") {
    return getOwnLook({ attr, op });
  }
  if (card === "the deleted digimon") {
    return getDeletedLook({ attr, op });
  }
  if (/suspended/.test(card)) {
    return attr === "dp" && op === "lte" ? { dpLessOrEqualToSuspendedDigimon: true } : undefined;
  }
  const selectionRef = cards.find(([pattern]) => pattern.test(card))?.[1];
  return selectionRef && { relativeTo: { attr, op, selectionRef } };
}

function getNamedCard(reference: string): string {
  return reference.replace(/^the (?:levels?|dp|play cost) of /, "").replace(/'s.*$| has$/, "");
}

function getAttribute(printed: string): Attribute {
  if (printed === "dp") {
    return "dp";
  }
  if (printed.startsWith("level")) {
    return "level";
  }
  return printed.endsWith("cards") ? "digivolutionCount" : "playCost";
}

type LookParams = { attr: Attribute; op: "lte" | "gte" };

function getOwnLook({ attr, op }: LookParams): Filter {
  if (attr === "dp") {
    return { dp: { op, relativeToSource: true } };
  }
  return attr === "digivolutionCount"
    ? { digivolutionCardsCompareToSource: op }
    : { relativeTo: { attr, op, selectionRef: ComparedCard.SOURCE.value } };
}

function getDeletedLook({ attr, op }: LookParams): Filter | undefined {
  if (attr === "level") {
    return { levelComparison: { op, relativeTo: "lastDeleted" } };
  }
  return attr === "dp" ? { dp: { op, relativeTo: "lastDeleted" } } : undefined;
}

function getCountedLook({ attr, op, reference }: LookParams & { reference: string }): Filter | undefined {
  if (attr === "level" && op === "lte" && eitherSecurity.test(reference)) {
    return { level: { lte: { kind: "chooseEitherSecurityCount" } } };
  }
  const counted = reference
    .replace(/^the (?:number of |total )?/, "")
    .replace(/\bcards in your hand$/, "cards from hand")
    .replace(/\btheir security\b/, "your opponent's security")
    .replace(/^your opponent's memory$/, "memory your opponent has");
  const scaling = readPrintedScaling({ text: `for each ${counted}`, values: [], filters: [] });
  if (!scaling) {
    return undefined;
  }
  if (attr === "level") {
    return { levelComparison: { op, value: 0, scaling } };
  }
  return attr === "playCost" && op === "lte" ? { playCostLte: 0, playCostLteScaling: scaling } : undefined;
}

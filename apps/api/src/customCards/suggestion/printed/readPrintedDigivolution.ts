import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { includeBreedingArea } from "#api/customCards/suggestion/printed/includeBreedingArea";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { playSourcePatterns } from "#api/customCards/suggestion/printed/playSourcePatterns";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readDnaDigivolution } from "#api/customCards/suggestion/printed/readDnaDigivolution";
import { readPlaySource } from "#api/customCards/suggestion/printed/readPlaySource";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const { target } = printedPatterns;
const term = [
  "without paying the cost",
  "with the cost reduced by #",
  "for (?:(?:a|the) )?(?:(?:digivolution|memory|play) )?cost of #",
  "for (?:its|the) (?:(?:digivolution|memory) )?cost",
  "ignoring (?:(?:its|their|the|all) )?digivolution requirements",
  "ignoring (?:its |the )?level",
].join("|");
const place = "(?: in the breeding area| on the field)";
const digivolved = new RegExp(
  `^(?:(?<target>${target})(?: or (?<other>\\{cards\\}))?(?<place>${place})? (?<choice>(?:may|can) )?digivolves?|(?<asked>you (?:may|can) )?digivolve (?<chosen>${target})(?<chosenPlace>${place})?) into (?:(?:an? |# )?(?<into>\\{cards\\})(?: or (?:an? |# )?(?<otherInto>\\{cards\\}))?(?<matching> with matching colors)?(?: (?:from |in )?(?<source>${playSourcePatterns.any}))?|(?<self>this card))(?<terms>[ ,]{1,2}(?:${term})(?: and |,and |,| )?(?:${term})?)?$`,
);
const digivolutionZones: Readonly<Partial<Record<ZoneRef, ZoneRef>>> = {
  hand: "hand",
  trash: "trash",
  underTamers: "digivolutionCardsUnderTamers",
  underThisTamer: "underThisTamer",
  security: "security",
};
const ownZones: Readonly<Partial<Record<CardPlace, ZoneRef>>> = {
  [CardPlace.HAND.value]: "hand",
  [CardPlace.TRASH.value]: "trash",
};

type Printed = Record<string, FoldedClause | undefined>;
type Terms = Pick<
  Extract<Action, { kind: "Digivolve" }>,
  "payCost" | "reduceCost" | "costOverride" | "ignoreRequirements" | "ignoreLevelRequirement"
>;

export function readPrintedDigivolution({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: digivolved });
  if (!printed) {
    return readDnaDigivolution({ clause, cardPlace });
  }
  const { self, choice, asked } = printed;
  const digivolving = readDigivolvingTarget({ printed, subject });
  const ownZone = cardPlace && ownZones[cardPlace];
  const into = self ? { isSelfRef: true } : readResult(printed);
  const from = self ? ownZone && [ownZone] : readSources(printed.source);
  const terms = readTerms(printed.terms);
  const isMatched = !printed.matching || terms?.ignoreLevelRequirement;
  return digivolving && into && from && terms && isMatched && !(self && digivolving.isSelf)
    ? {
        kind: "Digivolve",
        target: digivolving,
        into,
        from,
        ...terms,
        ...(printed.matching && { colorsMatchDigivolvingSource: true }),
        ...((choice ?? asked) && { optional: true }),
      }
    : undefined;
}

type TargetParams = { printed: Printed; subject: Target | undefined };

function readDigivolvingTarget({ printed, subject }: TargetParams): Target | undefined {
  const { other, chosen } = printed;
  const clause = printed.target ?? chosen;
  const where = (printed.place ?? printed.chosenPlace)?.text;
  const isBred = where === " in the breeding area";
  const isOnlyOne = clause?.text === "your {cards}";
  const found = readPrintedTarget({
    clause: isOnlyOne ? { ...clause, text: "# of your {cards}", values: [1] } : clause,
    subject,
  });
  const [either] = other?.filters ?? [];
  if (!found || found.count === "all" || (where && found.filter.controller !== "mine") || (other && !either)) {
    return undefined;
  }
  const { controller, ...cards } = found.filter;
  const known = either ? { ...found, filter: { or: [cards, either], controller } } : found;
  if (isBred) {
    return { ...known, filter: { ...known.filter, zone: "breeding" } };
  }
  return where ? includeBreedingArea(known) : known;
}

function readResult({ into, otherInto }: Printed): Filter | undefined {
  const results = [into, otherInto].flatMap((printed) => (printed ? [printed.filters[0]] : []));
  const known = results.filter((filter) => filter !== undefined && (!filter.kind || filter.kind.join() === "Digimon"));
  if (known.length === 0 || known.length < results.length) {
    return undefined;
  }
  const [first, other] = known;
  return { ...(other ? { or: [first, other] as Filter[] } : first), controllerDefault: "mine" };
}

function readSources(clause: FoldedClause | undefined): ZoneRef[] | undefined {
  if (!clause) {
    return ["hand"];
  }
  const source = readPlaySource({ clause });
  const zones = source?.from.map((zone) => digivolutionZones[zone]).filter((zone) => zone !== undefined);
  const isShown = !source?.from.includes("security") || source.facts.faceUp;
  return zones?.length === source?.from.length && isShown ? zones : undefined;
}

function readTerms(clause: FoldedClause | undefined): Terms | undefined {
  const text = clause?.text ?? "";
  const payments = text.match(/\bcost\b/g) ?? [];
  const value = getPrintedCount(clause);
  const isReduced = text.includes("reduced by #");
  const isFixed = text.includes("cost of #");
  if (payments.length > 1 || ((isReduced || isFixed) && value === undefined)) {
    return undefined;
  }
  return {
    payCost: !text.includes("without paying"),
    ...(isReduced && { reduceCost: value }),
    ...(isFixed && { costOverride: value }),
    ...(text.includes("requirements") && { ignoreRequirements: true }),
    ...(/\blevel\b/.test(text) && { ignoreLevelRequirement: true }),
  };
}

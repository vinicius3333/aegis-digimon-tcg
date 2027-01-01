import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { KEYWORDS, type Keyword } from "@aegis/shared/effects/ir/keywords";
import type { ClauseTemplate, ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import { getCardPredicates } from "#api/customCards/suggestion/getCardPredicates";
import { comparedPatterns } from "#api/customCards/suggestion/printed/comparedPatterns";
import { getComparedLook } from "#api/customCards/suggestion/printed/getComparedLook";
import { getSameLook } from "#api/customCards/suggestion/printed/getSameLook";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";

export type CardPhrase = { start: number; end: number; firstSlot: number; slotCount: number; predicates: string };
type Reader = { text: string; position: number; values: readonly ClauseValue[]; nextSlot: number };
type NameReference = NonNullable<Filter["nameOrTrait"]>[number];
type Match = NameReference["match"];

const names = String.raw`\[\*\](?:(?:,or|,|\/|or)\[\*\])*`;
const colors = "red|blue|yellow|green|black|purple|white";
const colorList = String.raw`(?:${colors})(?:(?:, ?or |, ?| and/or | or |/)(?:${colors}))*`;
const leadingLook = String.raw`${names}(trait|text(?= (?:cards?|digimon|tamer|option|or ?\[))) `;
const costNames = "(?:play cost or use|play or use|play|use) cost";
const kindByWord: Readonly<Record<string, Filter["kind"]>> = {
  digimon: ["Digimon"],
  tamer: ["Tamer"],
  option: ["Option"],
  "digi-egg": ["DigiEgg"],
  "digimon or tamer": ["Digimon", "Tamer"],
  "digimon or option": ["Digimon", "Option"],
  "tamer or option": ["Tamer", "Option"],
  "digimon and tamer": ["Digimon", "Tamer"],
};
const extremes = "(lowest|highest) (level|dp|play cost)";
const extremeNames: Readonly<Record<string, string>> = { level: "Level", dp: "DP", "play cost": "PlayCost" };
const keywordNames = new Map<string, Keyword>(KEYWORDS.map((keyword) => [foldKeyword(keyword), keyword]));
const slot = /#|\[\*\]/g;
const stickyPatterns = new Map<string, RegExp>();
const phraseStart = /(?<!\b(?:this|that|those|these|security|linked|top|bottom) ?)(?:(?<![\w-])(?=[a-z#])|(?=\[\*\]))/g;
const namedCardKeys: ReadonlySet<string> = new Set([
  "colors",
  "levels",
  "levelComparison",
  "playCostLte",
  "playCostGte",
  "playCostOneOf",
] satisfies (keyof Filter)[]);

export function readCardPhrases({ template, values }: ClauseTemplate): CardPhrase[] {
  const phrases: CardPhrase[] = [];
  let end = 0;
  let counted = 0;
  let firstSlot = 0;
  for (const { index: start } of template.matchAll(phraseStart)) {
    if (start < end) {
      continue;
    }
    firstSlot += countSlots(template.slice(counted, start));
    counted = start;
    const reader = { text: template, position: start, values, nextSlot: firstSlot };
    const filter = readPhrase(reader);
    const card = filter && !isNameOnlyFilter(filter) ? getCardPredicates(filter) : undefined;
    if (card && Object.keys(card.others).length === 0) {
      end = reader.position;
      phrases.push({
        start,
        end,
        firstSlot,
        slotCount: countSlots(template.slice(start, end)),
        predicates: card.predicates,
      });
    }
  }
  return phrases;
}

function countSlots(text: string): number {
  return text.match(slot)?.length ?? 0;
}

function isSingleCount({ text, position, values, nextSlot }: Reader): boolean {
  return !/# ?$/.test(text.slice(0, position)) || values[nextSlot - 1] === 1;
}

function readPhrase(reader: Reader): Filter | undefined {
  const start = { ...reader };
  const first = readCard(reader);
  if (first === undefined) {
    return undefined;
  }
  const alternatives = [first];
  const isOneCard = isSingleCount(start);
  for (;;) {
    const before = { ...reader };
    const isCounted = take(reader, /,? ?or # ?/) !== undefined;
    const isAnother = isCounted
      ? takeNumber(reader) === 1 && isOneCard
      : take(reader, /,? ?or(?: an?)?(?: |(?=\[))/) !== undefined;
    const another = isAnother ? readCard(reader) : undefined;
    const isNextClause =
      reader.text[before.position] === "," && /^ (?:is|are) /.test(reader.text.slice(reader.position));
    if (another === undefined || isNextClause) {
      Object.assign(reader, before);
      return alternatives.length === 1 ? first : { or: alternatives };
    }
    alternatives.push(another);
  }
}

function readCard(reader: Reader): Filter | undefined {
  const filter: Filter = {};
  for (let count = 1; readLeadingPredicate({ reader, filter }); count += 1) {
    if (Object.keys(filter).length < count) {
      return undefined;
    }
  }
  const hasLeadingPredicate = Object.keys(filter).length > 0;
  const head = take(
    reader,
    /(digi-egg|digimon and tamer|(?:digimon|tamer)(?: cards?)? or (?:tamer|option)|digimon|tamer|option)s?(?: cards?)?(?![\w-]| side)/,
  );
  const kind = head && kindByWord[(head[1] ?? "").replace(/ cards?/, "")];
  if (kind !== undefined) {
    filter.kind = kind;
  } else if (take(reader, /cards?(?![\w-])/) === undefined) {
    const isNamed = Object.keys(filter).every((key) => namedCardKeys.has(key));
    const isOther = Object.keys(filter).join() === "excludeSelf";
    const tokens =
      hasLeadingPredicate && !isOther && !isNamed
        ? undefined
        : takeNames(
            reader,
            new RegExp(
              `(${names})(?:(?:s${hasLeadingPredicate ? "" : "| ?cards?"})(?![\\w-])|(?! ?(?:cards?|digimon|option|tamer|text|trait)\\b))`,
            ),
          );
    if (tokens === undefined) {
      return undefined;
    }
    filter.nameOrTrait = [{ tokens, match: "nameExact" }];
    const isJoined = /^\][\w-]/.test(reader.text.slice(reader.position - 1));
    const isClear = isOther || readTrailingPredicates({ reader, filter }) === undefined;
    return isClear && !(isJoined && isNameOnlyFilter(filter)) ? filter : undefined;
  }
  take(reader, / in play(?= ?with)/);
  const alternative = readTrailingPredicates({ reader, filter });
  if (alternative !== undefined && filter.or !== undefined) {
    return undefined;
  }
  const isDescribed = Object.keys(filter).length > 0;
  return isDescribed || alternative !== undefined
    ? alternative === undefined
      ? filter
      : { ...filter, or: alternative }
    : undefined;
}

type PredicateParams = { reader: Reader; filter: Filter };

function readLeadingPredicate({ reader, filter }: PredicateParams): boolean {
  const state = take(reader, /(other|another|suspended|unsuspended|non-digi-egg)(?: |(?=\[))/)?.[1];
  if (state !== undefined) {
    Object.assign(
      filter,
      state === "suspended" || state === "unsuspended"
        ? { suspended: state === "suspended" }
        : state === "non-digi-egg"
          ? { kind: ["Digimon", "Tamer", "Option"] }
          : { excludeSelf: true },
    );
    return true;
  }
  const extreme = take(reader, new RegExp(`${extremes}(?: |(?=\\[))`));
  if (extreme !== undefined) {
    filter.superlative = getExtreme(extreme);
    return true;
  }
  const otherColor = take(reader, new RegExp(`non-(${colors})(?: |(?=\\[))`))?.[1];
  if (otherColor !== undefined) {
    filter.excludeColors = readColors(otherColor);
    return true;
  }
  const otherNames = takeNames(reader, new RegExp(`non-(${names})(?= ?(?:cards?|digimon|option|tamer)\\b)`));
  if (otherNames !== undefined) {
    filter.excludeNameOrTrait = [{ tokens: otherNames, match: "nameExact" }];
    take(reader, / /);
    return true;
  }
  const several = take(reader, /(single|multi)-?colou?r(?:ed)?(?: |(?=\[))/)?.[1];
  if (several !== undefined) {
    Object.assign(filter, several === "single" ? { colorCount: 1 } : { colorCountMin: 2 });
    return true;
  }
  if (take(reader, /#-color(?: |(?=\[))/) !== undefined) {
    filter.colorCount = takeNumber(reader);
    const joined = take(reader, new RegExp(`(${colors}) and (${colors})(?: |(?=\\[))`))?.[0];
    if (joined !== undefined) {
      filter.and = readColors(joined)?.map((color) => ({ colors: [color] }));
    }
    return true;
  }
  const isColorOrTrait =
    filter.or === undefined && take(reader, new RegExp(`(?=${colorList} or ?${names}trait )`)) !== undefined;
  const either = isColorOrTrait ? take(reader, new RegExp(`(${colorList}) or ?`))?.[1] : undefined;
  if (either !== undefined) {
    const tokens = takeNames(reader, new RegExp(`(${names})trait `)) ?? [];
    filter.or = [{ colors: readColors(either) }, { nameOrTrait: [{ tokens, match: "trait" }] }];
    return true;
  }
  const printedColors = take(reader, new RegExp(`(${colorList})(?: |(?=\\[))`))?.[1];
  if (printedColors !== undefined) {
    filter.colors = readColors(printedColors);
    return true;
  }
  if (take(reader, /(?:level |lv\.)# or #(?: |(?=\[))/) !== undefined) {
    filter.levels = [takeNumber(reader), takeNumber(reader)];
    return true;
  }
  const level = take(reader, /(?:level |lv\.)#(?: or (lower|higher))?(?: |(?=\[))/);
  if (level !== undefined) {
    Object.assign(filter, getLevel({ value: takeNumber(reader), limit: level[1] }));
    return true;
  }
  const cost = take(
    reader,
    new RegExp(
      `(?:${costNames}(?: of)? # or (lower|less|higher|more)|# (?:play|use) cost(?: or (lower|less|higher|more))?)(?: |(?=\\[))`,
    ),
  );
  if (cost !== undefined) {
    Object.assign(filter, getCost({ value: takeNumber(reader), limit: cost[1] ?? cost[2] }));
    return true;
  }
  const dp = take(reader, /# dp(?: or (lower|less|higher|more))?(?: |(?=\[))/);
  if (dp !== undefined) {
    filter.dp = { op: getPowerOperator(dp[1]), value: takeNumber(reader) };
    return true;
  }
  if (readLeadingLooks({ reader, filter })) {
    return true;
  }
  const shared = takeNames(reader, /(\[\*\] ?and ?\[\*\])trait /);
  if (shared !== undefined) {
    filter.and = readSharedTraits(shared);
    return true;
  }
  return false;
}

function readLeadingLooks({ reader, filter }: PredicateParams): boolean {
  const looks: NameReference[] = [];
  for (;;) {
    const place = take(reader, new RegExp(`(?=${leadingLook})`))?.[1];
    const tokens = place && takeNames(reader, new RegExp(`(${names})${place} `));
    if (!tokens) {
      return false;
    }
    looks.push({ tokens, match: place === "text" ? "text" : "trait" });
    if (take(reader, new RegExp(`or ?(?=${leadingLook})`)) === undefined) {
      filter.nameOrTrait = [...(filter.nameOrTrait ?? []), ...looks];
      return true;
    }
  }
}

function readTrailingPredicates({ reader, filter }: PredicateParams): Filter[] | undefined {
  let start = / ?(?:with(?!out)|whose|that ha(?:s|ve)|(?=(?:that's|that is|that are) |without)) ?/;
  for (;;) {
    readExcludedNames({ reader, filter });
    if (filter.excludeSelf && take(reader, / ?with the same name as this digimon/) !== undefined) {
      filter.isSameName = true;
    }
    const before = { ...reader };
    const hasStart = take(reader, start) !== undefined;
    const found = hasStart ? readTrailingPredicate({ reader, filter }) : undefined;
    if (found === undefined) {
      Object.assign(reader, before);
      return undefined;
    }
    const alternatives = [found];
    for (;;) {
      const beforeOr = { ...reader };
      const isLinked = take(reader, / ?or ?(?:(?:with(?!out)|has|have) ?)?/) !== undefined;
      const isStated = take(reader, /(?=that(?:'s| is| are) )/) !== undefined;
      const stated = isLinked ? readTrailingPredicate({ reader, filter }) : undefined;
      const alternative = stated && isStated ? readJoinedLook({ reader, filter: stated }) : stated;
      if (alternative === undefined) {
        Object.assign(reader, beforeOr);
        break;
      }
      alternatives.push(alternative);
    }
    const isPlain = alternatives.every(
      ({ nameOrTrait, excludeNameOrTrait }) => nameOrTrait !== undefined && excludeNameOrTrait === undefined,
    );
    if (isPlain && filter.nameOrTrait === undefined) {
      filter.nameOrTrait = alternatives.flatMap(({ nameOrTrait = [] }) => nameOrTrait);
    } else if (isPlain && alternatives.length === 1 && filter.and === undefined) {
      filter.and = [{ nameOrTrait: filter.nameOrTrait }, ...alternatives];
      delete filter.nameOrTrait;
    } else if (alternatives.length === 1 && !Object.keys(found).some((key) => key in filter)) {
      Object.assign(filter, found);
    } else if (alternatives.length > 1) {
      return alternatives;
    } else {
      Object.assign(reader, before);
      return undefined;
    }
    start = / ?and ?(?:(?:with(?!out)|has|have) ?)?/;
  }
}

function readTrailingPredicate({ reader, filter }: PredicateParams): Filter | undefined {
  if (take(reader, /(?:the |a )?same colors? as (?:any|one) of your digimon on the field(?![\w'-])/)) {
    return { sharesColorWithControllersFieldDigimon: true };
  }
  const stated = readStatedLook(reader) ?? readMissingLook(reader);
  if (stated !== undefined) {
    return stated;
  }
  const traits = takeNames(reader, new RegExp(`(?:the|an?)? ?(${names})trait(?![\\w-])`));
  if (traits !== undefined) {
    return { nameOrTrait: [{ tokens: traits, match: "trait" }] };
  }
  const shared = takeNames(reader, /(?:the|an?)? ?(\[\*\] ?and ?\[\*\])trait(?![\w-])/);
  if (shared !== undefined) {
    return { and: readSharedTraits(shared) };
  }
  const before = { ...reader };
  const tokens = takeNames(reader, new RegExp(`(?:the ?)?(${names})(?=in |,other than)`));
  const asideTokens = tokens && takeNames(reader, new RegExp(`,other than ?(${names})(?:trait)?,`));
  const place =
    tokens &&
    take(
      reader,
      /in (?:its|their) (names?|texts?|traits|forms? or types?|forms?|types?|attributes?)(?![\w-])|in (?:one|any) of (?:its|their) traits/,
    );
  if (tokens !== undefined && place !== undefined) {
    const match = getNameMatch(place[1]);
    const nameOrTrait: NameReference[] = [{ tokens, match }];
    if (match === "name" && take(reader, / or (?:in its )?digivolution cards/) !== undefined) {
      return { or: [{ nameOrTrait }, { digivolutionStackNameOrTrait: [{ tokens, match: "nameExact" }] }] };
    }
    const excluded = asideTokens ?? takeNames(reader, new RegExp(` ?\\(other than ?(${names})\\) ?(?=or\\b)`));
    if (excluded === undefined) {
      return { nameOrTrait };
    }
    return match === "traitContains"
      ? { nameOrTrait, excludeNameOrTrait: [{ tokens: excluded, match: "trait" }] }
      : match === "name"
        ? { nameOrTrait, excludeNameOrTrait: [{ tokens: excluded, match: "nameExact" }] }
        : undefined;
  }
  Object.assign(reader, before);
  const compared = readComparedPredicate(reader);
  if (compared !== undefined) {
    return compared;
  }
  if (take(reader, /(?:an? )?(?:(?:play|use|memory) )?costs? of # or #(?![\w-])/) !== undefined) {
    return { playCostOneOf: [takeNumber(reader), takeNumber(reader)] };
  }
  if (take(reader, /the same colors? as (?:any|one) of this digimon's digivolution cards/) !== undefined) {
    return { colorMatchesAnyDigivolutionCard: true };
  }
  const cost = take(
    reader,
    /(?:an? )?(?:(?:play|use|play or use|memory) )?costs? (?:of )?#(?: or (less|lower|more|higher))?/,
  );
  if (cost !== undefined) {
    const comparison = getCost({ value: takeNumber(reader), limit: cost[1] });
    if (!filter.kind && /^(?:an? )?use cost/.test(cost[0])) {
      return { kind: ["Option"], ...comparison };
    }
    return comparison;
  }
  const level = take(reader, /an? level of #(?: or (less|lower|more|higher))?/);
  if (level !== undefined) {
    return getLevel({ value: takeNumber(reader), limit: level[1] });
  }
  const dp = take(reader, /# dp(?: or (less|lower|more|higher))?(?![\w-])/);
  if (dp !== undefined) {
    return { dp: { op: getPowerOperator(dp[1]), value: takeNumber(reader) } };
  }
  const extreme = take(reader, new RegExp(`the ${extremes}`));
  if (extreme !== undefined) {
    return { superlative: getExtreme(extreme) };
  }
  const stack = take(reader, /the (most|fewest|least) digivolution cards/)?.[1];
  if (stack !== undefined) {
    return { superlative: stack === "most" ? "highestDigivolutionCards" : "lowestDigivolutionCards" };
  }
  const keyword = take(reader, /<([a-z -]+)>(?: ?in (?:its|their) texts?)?/);
  if (keyword !== undefined) {
    const known = keywordNames.get(foldKeyword(keyword[1] ?? ""));
    const isStated = known !== "Save" && /texts?$/.test(keyword[0]);
    return known && (isStated ? readPrintedText(keyword[1]) : { keywords: [known] });
  }
  const timing = take(reader, /an? ?\[(on deletion|on play|when attacking|when digivolving)\] ?effects?(?![\w-])/)?.[1];
  if (timing !== undefined) {
    return readPrintedText(timing);
  }
  if (take(reader, /# colors/) !== undefined) {
    return { colorCount: takeNumber(reader) };
  }
  if (take(reader, /# or more colors/) !== undefined) {
    return { colorCountMin: takeNumber(reader) };
  }
  if (take(reader, /# or more (?:digivolution cards|cards under (?:it|them)(?![\w-]))/) !== undefined) {
    return { digivolutionCardsAtLeast: takeNumber(reader) };
  }
  if (take(reader, /# or fewer (?:digivolution cards|cards under (?:it|them)(?![\w-]))/) !== undefined) {
    return { digivolutionCardsAtMost: takeNumber(reader) };
  }
  if (take(reader, /# or more same-level cards in (?:its|their) stacks?/) !== undefined) {
    return { stackHasSameLevelCards: takeNumber(reader) };
  }
  if (take(reader, /face-down digivolution cards/) !== undefined) {
    return { digivolutionCards: "hasFaceDown" };
  }
  if (take(reader, /digivolution cards|(?:a digivolution card|cards under (?:it|them))(?![\w-])/) !== undefined) {
    return { digivolutionCards: "hasAny" };
  }
  if (take(reader, /no (?:digivolution cards|cards under (?:it|them)(?![\w-]))/) !== undefined) {
    return { digivolutionCards: "none" };
  }
  if (take(reader, /(?:an? )?digixros requirements?(?![\w-])/) !== undefined) {
    return { hasDigiXrosRequirements: true };
  }
  return take(reader, /(?:an )?inherited effects?/) === undefined ? undefined : { hasInheritedEffects: true };
}

function readJoinedLook({ reader, filter }: PredicateParams): Filter {
  const before = { ...reader };
  const joined =
    take(reader, / and (?:has|have) /) === undefined ? undefined : readTrailingPredicate({ reader, filter: {} });
  if (joined === undefined || Object.keys(joined).some((key) => key in filter)) {
    Object.assign(reader, before);
    return filter;
  }
  return { ...filter, ...joined };
}

function readPrintedText(printed = ""): Filter {
  const token = printed.replace(/(?<![a-z])[a-z]/g, (letter) => letter.toUpperCase());
  return { nameOrTrait: [{ tokens: [token], match: "text" }] };
}

function readSharedTraits(traits: readonly string[]): Filter[] {
  return traits.map((token) => ({ nameOrTrait: [{ tokens: [token], match: "trait" }] }));
}

function readStatedLook(reader: Reader): Filter | undefined {
  const before = { ...reader };
  const isStated = take(reader, /(?:that's|that is|that are) /) !== undefined;
  const printedColors = isStated ? take(reader, new RegExp(`(${colorList})(?![\\w-])`))?.[1] : undefined;
  if (printedColors !== undefined) {
    return { colors: readColors(printedColors) };
  }
  const level = isStated ? take(reader, /level #(?: or (lower|higher))?(?![\w-])/) : undefined;
  if (level !== undefined) {
    return getLevel({ value: takeNumber(reader), limit: level[1] });
  }
  Object.assign(reader, before);
  return undefined;
}

function readMissingLook(reader: Reader): Filter | undefined {
  const before = { ...reader };
  if (take(reader, /without (?:any )?(?:digivolution cards|cards under (?:it|them))(?![\w-])/) !== undefined) {
    return { digivolutionCards: "none" };
  }
  const traits = takeNames(
    reader,
    new RegExp(`without ?(?:the ?)?(${names})(?:in (?:its|their) traits|trait)(?![\\w-])`),
  );
  if (traits !== undefined) {
    return { excludeNameOrTrait: [{ tokens: traits, match: "trait" }] };
  }
  const named = takeNames(reader, new RegExp(`without ?(${names})in (?:its|their) names?(?![\\w-])`));
  if (named !== undefined) {
    return { excludeNameOrTrait: [{ tokens: named, match: "name" }] };
  }
  const keyword = keywordNames.get(foldKeyword(take(reader, /without ?<([a-z -]+)>/)?.[1] ?? ""));
  if (keyword !== undefined) {
    return { excludeKeywords: [keyword] };
  }
  Object.assign(reader, before);
  return undefined;
}

function readComparedPredicate(reader: Reader): Filter | undefined {
  const before = { ...reader };
  const matched = take(reader, comparedPatterns.same)?.[1];
  const twin = matched && take(reader, comparedPatterns.reference)?.[0];
  const look = matched && twin ? getSameLook({ attribute: matched, reference: twin }) : undefined;
  if (look !== undefined) {
    return look;
  }
  Object.assign(reader, before);
  const [, named, ...printed] = take(reader, comparedPatterns.lead) ?? [];
  const [less, equal, high, leading, led, plain] = printed;
  const attribute = named ?? led ?? plain;
  const isYours = attribute === "dp" && take(reader, /# of your ?/) !== undefined && takeNumber(reader) === 1;
  const yours = isYours ? readCard(reader) : undefined;
  const reference = yours === undefined ? take(reader, comparedPatterns.reference)?.[0] : undefined;
  const limit = less ?? equal ?? high ?? leading ?? take(reader, comparedPatterns.trailingLimit)?.[1];
  const highest =
    yours && limit && getOperator(limit) === "lte" ? { ...yours, controller: "mine" as const } : undefined;
  const compared =
    attribute && reference && limit
      ? getComparedLook({ attribute, limit, reference })
      : highest && { dp: { op: "lte" as const, relativeToFilter: highest } };
  if (compared === undefined) {
    Object.assign(reader, before);
  }
  return compared;
}

function readExcludedNames({ reader, filter }: PredicateParams): void {
  const before = { ...reader };
  const isAside = take(reader, /, ?(?=other than)/) !== undefined;
  const isBracketed = take(reader, / ?(?=\(other than)/) !== undefined;
  const tokens = takeNames(
    reader,
    new RegExp(` ?\\(?other than ?(${names})(?! ?(?:trait|text)\\b|(?:,or|,|\\/|or)\\[)(?:\\) ?)?`),
  );
  const isClosed = !isAside || take(reader, /, ?/) !== undefined;
  if (tokens === undefined || !isClosed || filter.excludeNameOrTrait !== undefined) {
    Object.assign(reader, before);
    return;
  }
  const isTrait = isBracketed && filter.nameOrTrait?.at(-1)?.match === "traitContains";
  filter.excludeNameOrTrait = [{ tokens, match: isTrait ? "trait" : "nameExact" }];
}

function getNameMatch(place: string | undefined): Match {
  if (place === undefined) {
    return "traitContains";
  }
  return place.startsWith("name") ? "name" : place.startsWith("text") ? "text" : "trait";
}

function readColors(printed: string): Filter["colors"] {
  return (printed.match(new RegExp(colors, "g")) ?? []).map(
    (color) => `${color.charAt(0).toUpperCase()}${color.slice(1)}`,
  ) as Filter["colors"];
}

function getExtreme([, end = "", attribute = ""]: RegExpExecArray): Filter["superlative"] {
  return `${end}${extremeNames[attribute]}` as Filter["superlative"];
}

function foldKeyword(keyword: string): string {
  return keyword.replace(/[ -]/g, "").toLowerCase();
}

function getOperator(limit: string | undefined): "lte" | "gte" {
  return limit === "lower" || limit === "less" || limit === "fewer" ? "lte" : "gte";
}

function getPowerOperator(limit: string | undefined): "eq" | "lte" | "gte" {
  return limit === undefined ? "eq" : getOperator(limit);
}

function getLevel({ value, limit }: { value: number; limit: string | undefined }): Filter {
  return limit === undefined ? { levels: [value] } : { levelComparison: { op: getOperator(limit), value } };
}

function getCost({ value, limit }: { value: number; limit: string | undefined }): Filter {
  if (limit === undefined) {
    return { playCostOneOf: [value] };
  }
  return getOperator(limit) === "lte" ? { playCostLte: value } : { playCostGte: value };
}

function take(reader: Reader, { source }: RegExp): RegExpExecArray | undefined {
  const sticky = stickyPatterns.get(source) ?? new RegExp(source, "y");
  stickyPatterns.set(source, sticky);
  sticky.lastIndex = reader.position;
  const match = sticky.exec(reader.text) ?? undefined;
  if (match !== undefined) {
    reader.position = sticky.lastIndex;
  }
  return match;
}

function takeNumber(reader: Reader): number {
  reader.nextSlot += 1;
  return Number(reader.values[reader.nextSlot - 1]);
}

function takeNames(reader: Reader, pattern: RegExp): string[] | undefined {
  const match = take(reader, pattern);
  if (match === undefined) {
    return undefined;
  }
  const firstSlot = reader.nextSlot;
  reader.nextSlot += countSlots(match[1] ?? "");
  return reader.values.slice(firstSlot, reader.nextSlot).map(String);
}

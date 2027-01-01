import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { isPlayedForm } from "#api/customCards/suggestion/printed/isPlayedForm";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { playSourcePatterns } from "#api/customCards/suggestion/printed/playSourcePatterns";
import { readPlaySource } from "#api/customCards/suggestion/printed/readPlaySource";

type Params = { clause: FoldedClause; subject?: Target };
type Printed = Record<string, FoldedClause | undefined>;

const played = new RegExp(
  String.raw`^(?<choice>you may )?(?<verb>play or use|play|use) (?<cards>(?:(?:(?<upTo>up to )?#|(?<article>an?)) )?(?<open>face-up )?(?:\{cards\}|cards?))(?: or (?<alternative>(?:(?<otherUpTo>up to )?# |an? )?\{cards\}))?(?: with different (?<differing>names|levels|colors))? (?:from )?(?<source>${playSourcePatterns.any})(?: as (?:an? )?(?<form>\{cards\}))?(?<breeding> (?:to|in) (?:an empty space in )?(?:your|the) (?:empty )?breeding area)?(?<suspended> suspended)? (?:without paying the cost|with (?:the|its) cost reduced by (?<reduction>#)|(?<paid>for (?:its|the) (?:(?:play|memory|use) )?cost)|for an? (?:(?:play|memory) )?cost of (?<fixed>#))(?<silent> without \[on play\] effects)?(?: except (?:cards with the same names? as any of (?<distinct>your \{cards\})|(?<excluded>\{cards\})))?(?<colorless>,? ?ignoring (?:its |the )?color requirements)?$`,
);
const returnedOrPlayed =
  /^(?<choice>you may )?return to hand or play (?<cards># \{cards\}) from (?:this digimon's|its) digivolution cards without paying the cost$/;
const budgeted =
  /^(?<choice>you may )?play up to (?<budget>#) play costs?(?:'s?)? (?:in )?total worth of (?<cards>\{cards\}) from (?:(?<stack>(?:this digimon's|its) digivolution cards)|(?<source>hand or trash|trash or hand|hand|trash)) without paying the cost$/;
const playedByOpponent =
  /^your opponent (?:(?<choice>may play)|plays) (?<cards>(?<count>#) \{cards\}) from their (?<source>hand|trash)(?<suspended> suspended)? without paying the cost(?<silent> without \[on play\] effects)?$/;
const usedKinds = ["Digimon", "Tamer", "Option"] as const;

type PlayParams = { printed: Printed; subject?: Target };

export function readPrintedPlay({ clause, subject }: Params): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: played });
  return printed
    ? (readPlayChoice({ printed, subject }) ?? readPlay({ printed, subject }))
    : (readBudgetedPlay(clause) ?? readReturnOrPlay(clause) ?? readOpponentPlay(clause));
}

function readPlayChoice({ printed, subject }: PlayParams): Action | undefined {
  const { choice, verb, alternative, otherUpTo, upTo } = printed;
  const otherCount = getPrintedCount(alternative);
  const isSameCount = !upTo && !otherUpTo && getPlayedCount(printed) === otherCount;
  if (!alternative || otherCount === undefined || isSameCount || verb?.text !== "play") {
    return undefined;
  }
  const shared = { ...printed, choice: undefined, alternative: undefined };
  const first = readPlay({ printed: shared, subject });
  const other = readPlay({
    printed: { ...shared, cards: alternative, article: undefined, upTo: otherUpTo },
    subject,
  });
  return first && other
    ? { kind: "Modal", choose: 1, options: [[first], [other]], ...(choice && { optional: true }) }
    : undefined;
}

function readPlay({ printed, subject }: PlayParams): Action | undefined {
  const { choice, verb, upTo, open, reduction, paid, fixed, breeding, suspended, silent } = printed;
  const { distinct, excluded, colorless, form, differing } = printed;
  const source = readPlaySource({ clause: printed.source, subject });
  const count = getPlayedCount(printed);
  const filter = getPlayedCards(printed);
  if (!source || !filter || count === undefined || (source.isOneHost && count !== 1)) {
    return undefined;
  }
  const { from, facts, isOwnStack } = source;
  const isStackOnly = isOwnStack && from.length === 1;
  const reduceCostBy = getPrintedCount(reduction);
  const costOverride = getPrintedCount(fixed);
  const isMixable = from.every((zone) => zone === "hand" || zone === "trash") && verb?.text === "play" && count > 1;
  const isMixed = differing && isMixable && !printed.alternative && (upTo || differing.text === "colors");
  const isSameSecurity = !open || from.join() === "security";
  const isDistinct = !distinct || isFieldFilter(distinct.filters[0] ?? {});
  const isDistinctTamer = distinct?.filters[0]?.kind?.join() === "Tamer";
  const names = excluded?.filters[0];
  if (form && (verb?.text !== "play" || !isPlayedForm({ cards: filter, form: form.filters[0] }))) {
    return undefined;
  }
  if (fixed && (costOverride === undefined || count !== 1 || verb?.text !== "play")) {
    return undefined;
  }
  if (
    (differing && !isMixed) ||
    !isSameSecurity ||
    !isDistinct ||
    (names && !isNameOnlyFilter(names)) ||
    (reduction && !reduceCostBy)
  ) {
    return undefined;
  }
  const terms = {
    from,
    payCost: (reduction ?? paid ?? fixed) !== undefined,
    ...(reduceCostBy !== undefined && { reduceCostBy }),
    ...(costOverride !== undefined && { costOverride }),
    ...(choice && { optional: true }),
  };
  const cards = { ...filter, controller: "mine" as const, ...facts, ...(open && { faceUp: true }) };
  if (verb?.text === "use") {
    const isOption = !filter.kind || filter.kind.join() === "Option";
    const isPlain = !upTo && !breeding && !suspended && !silent && !distinct && !names && count === 1;
    const used = { ...cards, kind: ["Option" as const] };
    return isOption && isPlain
      ? {
          kind: "UseOptionWithoutCost",
          filter: used,
          ...(isOwnStack && { target: { filter: used, count: 1, source: "thisDigimon" as const } }),
          ...terms,
          ...(colorless && { waiveColorRequirement: true }),
        }
      : undefined;
  }
  const isDual = verb?.text === "play or use";
  const isOne = count === 1 && !upTo;
  const isPlayable = isDual
    ? isOne && (filter.kind?.includes("Option") ?? true)
    : !filter.kind || isFieldFilter(filter);
  if (!isPlayable || colorless || (breeding && (filter.kind ?? ["Digimon"]).join() !== "Digimon")) {
    return undefined;
  }
  return {
    kind: "PlayWithoutCost",
    ...(isDual && { chooseDualMode: true }),
    target: {
      filter: {
        ...cards,
        ...(breeding && { kind: ["Digimon"] }),
        ...(isDual && { kind: filter.kind ?? [...usedKinds] }),
        ...(names && { excludeNameOrTrait: names.nameOrTrait }),
        ...(isDistinctTamer && { excludeSameNameAsOwnTamers: true }),
        ...(differing?.text === "colors" && { differentColors: true }),
      },
      count,
      ...(upTo && { upTo: true }),
      ...(differing?.text === "names" && { distinctNames: true }),
      ...(differing?.text === "levels" && { distinctLevels: true }),
      ...(isOwnStack && !isStackOnly && { source: "thisDigimon" as const }),
    },
    ...(isStackOnly && { fromOwnDigivolutionStack: true }),
    ...terms,
    ...(breeding && { breeding: true }),
    ...(suspended && { suspended: true }),
    ...(silent && { suppressOnPlayEffects: true }),
    ...(distinct && !isDistinctTamer && { notSameNameAs: ["battleArea" as const] }),
  };
}

function getPlayedCount({ cards, article }: Printed): number | undefined {
  const isOne = article || (/^\{cards\}$/.test(cards?.text ?? "") && isNameOnlyFilter(cards?.filters[0] ?? {}));
  return isOne ? 1 : getPrintedCount(cards);
}

function getPlayedCards({ cards, alternative, article, verb }: Printed): Filter | undefined {
  const [first = getAnyCard(cards)] = cards?.filters ?? [];
  const [other] = alternative?.filters ?? [];
  if (!first || !other) {
    return alternative ? undefined : first;
  }
  const isOneOfEach = getPlayedCount({ cards, article }) === 1 && (alternative?.values[0] ?? 1) === 1;
  if (!isOneOfEach || verb?.text === "play or use") {
    return undefined;
  }
  if (verb?.text === "play") {
    return isFieldFilter(first) && isFieldFilter(other) ? { or: [first, other] } : undefined;
  }
  const { kind: firstKind, ...firstFacts } = first;
  const { kind: otherKind, ...otherFacts } = other;
  return [firstKind, otherKind].every((kind) => !kind || kind.join() === "Option")
    ? { or: [firstFacts, otherFacts] }
    : undefined;
}

function getAnyCard(cards: FoldedClause | undefined): Filter | undefined {
  return cards?.text.endsWith("{cards}") ? undefined : { kind: ["Digimon", "Tamer"] };
}

function readBudgetedPlay(clause: FoldedClause): Action | undefined {
  const { choice, budget, cards, stack, source } = matchFoldedClause({ clause, pattern: budgeted }) ?? {};
  const totalCost = getPrintedCount(budget);
  const [filter] = cards?.filters ?? [];
  return totalCost !== undefined && filter
    ? {
        kind: "PlayMultiple",
        filter: {
          ...filter,
          controllerDefault: "mine",
          ...(!filter.kind && { kind: ["Digimon", "Tamer"] }),
          ...(stack && { hostFilter: { isSelfRef: true } }),
        },
        from: stack ? ["digivolutionCards"] : getPrintedZones(source?.text),
        payCost: false,
        totalCost,
        ...(choice && { optional: true }),
      }
    : undefined;
}

function readReturnOrPlay(clause: FoldedClause): Action | undefined {
  const { choice, cards } = matchFoldedClause({ clause, pattern: returnedOrPlayed }) ?? {};
  const count = getPrintedCount(cards);
  const [filter] = cards?.filters ?? [];
  if (count === undefined || !filter || !isFieldFilter(filter)) {
    return undefined;
  }
  const held = { ...filter, controller: "mine", zone: "digivolutionCards", hostFilter: { isSelfRef: true } } as const;
  return {
    kind: "Modal",
    choose: 1,
    options: [
      [{ kind: "Return", target: { filter: held, count }, to: "hand" }],
      [
        {
          kind: "PlayWithoutCost",
          target: { filter: { ...filter, controller: "mine" }, count },
          fromOwnDigivolutionStack: true,
          from: ["digivolutionCards"],
          payCost: false,
        },
      ],
    ],
    ...(choice && { optional: true }),
  };
}

function readOpponentPlay(clause: FoldedClause): Action | undefined {
  const { choice, cards, source, suspended, silent } = matchFoldedClause({ clause, pattern: playedByOpponent }) ?? {};
  const count = getPrintedCount(cards);
  const [filter] = cards?.filters ?? [];
  return count !== undefined && filter && isFieldFilter(filter)
    ? {
        kind: "PlayWithoutCost",
        target: {
          filter: { ...filter, controller: "opponent" },
          count,
          ...(choice && { upTo: true }),
          chooser: "opponent",
        },
        from: getPrintedZones(source?.text),
        payCost: false,
        ...(choice && { optional: true }),
        ...(suspended && { suspended: true }),
        ...(silent && { suppressOnPlayEffects: true }),
      }
    : undefined;
}

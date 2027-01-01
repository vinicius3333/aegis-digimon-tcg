import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { RevealAddAction } from "@aegis/shared/effects/ir/actions/reveal";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { readRevealSlots } from "#api/customCards/suggestion/printed/readRevealSlots";
import { revealBlock } from "#api/customCards/suggestion/revealBlock";

type Slot = RevealAddAction["add"][number];
type Steps = Pick<RevealAddAction, "add" | "digivolveOption" | "optionalAfterReveal">;

const opening = String.raw`(?<choice>you may )?(?:reveal|(?<looks>look at)) (?:(?:the )?top (?<count>#) cards?|(?<listed>#) cards? from the top|the top card) of your deck`;
const revealed = new RegExp(
  `^${opening}(?:\\.(?<steps>[^.]+?))?(?:\\.(?:then,? ?)?| |(?:,| )(?:and|then) )(?:otherwise,? ?)?(?<rest>${revealBlock.ends})$`,
);
const looked = /^look at the top (?:(?<count>#) cards|card) of your deck$/;
const joint = /^(?<first>.+?)(?:,and | and )(?<second>(?:you may )?(?:add|play|place|trash) .+)$/;
const digivolved =
  /^(?:(?<target>this digimon|# of your \{cards\}) may digivolve|you (?:may|can) digivolve (?<chosen>this digimon|this card|# of your \{cards\})) into (?:an? |# )?(?<into>\{cards\}) among them without paying the cost$/;
const single = new RegExp(
  `^(?:if (?:that card is|it's) an? (?<cards>\\{cards\\}),|if (?:that card|it) has the (?<traits>${printedPatterns.names}) trait,)?(?:(?<choice>you may )?(?<verb>play) it without paying the cost|add it to hand)(?: if it's an? (?<condition>\\{cards\\}))?$`,
);

export function readPrintedDeckReveal(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: revealed });
  if (!printed?.rest) {
    return readLook(clause);
  }
  const { choice, looks, count, listed, steps, rest } = printed;
  const revealCount = getPrintedCount(count ?? listed) ?? 1;
  const known = steps ? (readSingle({ steps, revealCount }) ?? readSteps(steps)) : { add: [] };
  const end = known && readRest({ text: rest.text, isWhole: !steps });
  return end
    ? [
        {
          kind: "RevealAdd",
          revealCount,
          rest: end.rest,
          ...(looks && { isPrivate: true }),
          ...(choice && { optional: true }),
          ...known,
          add: [...known.add, ...end.add],
        } as RevealAddAction,
      ]
    : undefined;
}

function readLook(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: looked });
  return printed && [{ kind: "Look", zone: "deck", count: getPrintedCount(printed.count) ?? 1 }];
}

type RestParams = { text: string; isWhole: boolean };

function readRest({ text, isWhole }: RestParams): Pick<RevealAddAction, "rest" | "add"> | undefined {
  if (text.startsWith("add ")) {
    return isWhole ? undefined : { rest: "deckBottom", add: [{ filter: {}, count: "all", to: "hand" }] };
  }
  if (text.startsWith("trash ")) {
    return isWhole ? undefined : { rest: "trash", add: [] };
  }
  const [isTop, isBottom] = ["top", "bottom"].map((end) => text.includes(end));
  return { rest: isTop && isBottom ? "deckTopOrBottom" : isTop ? "deckTop" : "deckBottom", add: [] };
}

function readSteps(steps: FoldedClause): Steps | undefined {
  const digivolveOption = readDigivolveOption(steps);
  if (digivolveOption) {
    return { digivolveOption, add: [] };
  }
  const whole = readRevealSlots({ clause: steps });
  if (whole) {
    return { add: getOptionalSlots(whole) };
  }
  const joined = matchFoldedClause({ clause: steps, pattern: joint });
  const first = joined?.first && readRevealSlots({ clause: joined.first });
  const second = joined?.second && readRevealSlots({ clause: joined.second, previous: first?.slots.at(-1) });
  if (!first || !second) {
    return undefined;
  }
  return first.isOptional
    ? { add: [...first.slots, ...second.slots], optionalAfterReveal: true }
    : { add: [...first.slots, ...getOptionalSlots(second)] };
}

function getOptionalSlots({ slots, isOptional }: { slots: Slot[]; isOptional: boolean }): Slot[] {
  return slots.map((slot) => ({ ...slot, ...(isOptional && { optional: true }) }));
}

type SingleParams = { steps: FoldedClause; revealCount: number };

function readSingle({ steps, revealCount }: SingleParams): Steps | undefined {
  const printed = revealCount === 1 ? matchFoldedClause({ clause: steps, pattern: single }) : undefined;
  const { cards, traits, condition, choice, verb } = printed ?? {};
  const [described, ...others] = [cards, traits, condition].filter((part) => part !== undefined);
  const filter: Filter | undefined = traits
    ? { nameOrTrait: [{ tokens: traits.values.map(String), match: "trait" }] }
    : described?.filters[0];
  const isPlayable = !verb || !filter?.kind?.includes("Option");
  return filter && others.length === 0 && isPlayable
    ? { add: [{ filter, count: 1, to: verb ? "play" : "hand", ...(choice && { optional: true }) }] }
    : undefined;
}

function readDigivolveOption(clause: FoldedClause): RevealAddAction["digivolveOption"] {
  const printed = matchFoldedClause({ clause, pattern: digivolved });
  const chosen = printed?.target ?? printed?.chosen;
  const target = readPrintedTarget({
    clause: chosen && { ...chosen, text: chosen.text.replace("this card", "this digimon") },
  });
  const [into] = printed?.into?.filters ?? [];
  const isDigimon = into?.kind?.join() === "Digimon" || (into && !into.kind);
  return target?.count === 1 && isDigimon ? { into, target, payCost: false, optional: true } : undefined;
}

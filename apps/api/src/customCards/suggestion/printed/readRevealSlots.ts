import type { RevealAddAction } from "@aegis/shared/effects/ir/actions/reveal";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedHost } from "#api/customCards/suggestion/printed/readPrintedHost";
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { readRevealedCards } from "#api/customCards/suggestion/printed/readRevealedCards";
import { revealedCardList } from "#api/customCards/suggestion/printed/revealedCardList";

type Slot = RevealAddAction["add"][number];
type Disposition = Omit<Slot, "filter" | "count">;
type Params = { clause: FoldedClause; previous?: Slot };
type Slots = { slots: Slot[]; isOptional: boolean };

const among = "(?: (?:from )?among(?: (?:them|it|the revealed cards))?| of them)?";
const step = new RegExp(
  `^(?:(?:from )?among (?:them|the revealed cards),)?(?<choice>you may )?(?<verb>add|play or use|play|use|place|trash) (?:among them,)?(?<cards>${revealedCardList})${among}(?<terms> .+)?$`,
);
const either = new RegExp(
  `^(?<first>.+?),? ?or (?:you may )?(?<verb>add|place) (?:it|(?<cards># (?:such card|\\{cards\\})))${among} (?<terms>.+)$`,
);
const budgeted =
  /^(?<choice>you may )?play (?:any number of (?<cards>\{cards\}) whose (?:total )?play costs add up to (?<limit>#) or less|up to (?<worth>#) play cost's total worth of (?<others>\{cards\})) among them without paying the costs?$/;
const counted = /^(?<count>for (?:each|every) [^,]+),(?<step>.+)$/;
const payment = "(?:without paying the costs?|with the cost reduced by (?<reduction>#))";

const readPayment = (reduction: FoldedClause | undefined): Pick<Slot, "costDelta"> =>
  reduction ? { costDelta: getPrintedCount(reduction) } : {};

const dispositions: Readonly<Record<string, readonly PrintedForm<Disposition>[]>> = {
  add: [[/^to hand$/, () => ({ to: "hand" })]],
  trash: [[/^$/, () => ({ to: "trash" })]],
  play: [
    [
      new RegExp(`^(?<suspended>suspended )?${payment}$`),
      ({ suspended, reduction }) => ({ to: "play", ...(suspended && { suspended: true }), ...readPayment(reduction) }),
    ],
  ],
  use: [[/^without paying the costs?$/, () => ({ to: "useOption", payCost: false })]],
  "play or use": [
    [
      new RegExp(`^${payment}$`),
      ({ reduction }) => ({
        to: "play",
        ...(reduction ? readPayment(reduction) : { payCost: false }),
        orDispositions: [{ to: "useOption", filter: { kind: ["Option"] } }],
      }),
    ],
  ],
  place: [
    [
      /^(?:(?:at|on) (?:the )?(?<end>top|bottom) of your security stack|as (?:your|the) (?<place>top|bottom) security card)(?<down> face[- ]down)?$/,
      ({ end, place, down }) => ({
        to: "security",
        toTop: (end ?? place)?.text === "top",
        ...(down && { faceDown: true }),
      }),
    ],
    [
      /^(?<host>.+)$/,
      ({ host }) => {
        const printed = readPrintedHost(host);
        const isTamer = host && /\btamer\b/.test(host.text);
        return printed?.position === "bottom"
          ? {
              to: isTamer ? "underTamer" : "placeUnder",
              underFilter: printed.underFilter,
              ...(printed.faceDown && { faceDown: true }),
            }
          : undefined;
      },
    ],
  ],
};

export function readRevealSlots({ clause, previous }: Params): Slots | undefined {
  return (
    readBudget(clause) ?? readCounted(clause) ?? readEither({ clause, previous }) ?? readStep({ clause, previous })
  );
}

function readCounted(clause: FoldedClause): Slots | undefined {
  const printed = matchFoldedClause({ clause, pattern: counted });
  const scaling = printed?.count && readPrintedScaling(printed.count);
  const read = scaling && printed.step && readStep({ clause: printed.step });
  const [slot, ...others] = read ? read.slots : [];
  return read && slot && others.length === 0 && typeof slot.count === "number"
    ? { ...read, slots: [{ ...slot, count: 0, countModifier: { amount: slot.count, scaling } }] }
    : undefined;
}

function readStep({ clause, previous }: Params): Slots | undefined {
  const printed = matchFoldedClause({ clause, pattern: step });
  if (!printed?.cards) {
    return undefined;
  }
  const { choice, verb, cards, terms } = printed;
  const disposition = readDisposition({ verb: verb?.text, terms });
  const listed = disposition && readRevealedCards({ cards, previous })?.map((slot) => ({ ...slot, ...disposition }));
  const isReadable = listed?.every((slot) => isPlayableSlot(slot));
  return listed && isReadable ? { slots: listed, isOptional: choice !== undefined } : undefined;
}

function readEither({ clause, previous }: Params): Slots | undefined {
  const printed = matchFoldedClause({ clause, pattern: either });
  const usual = printed?.first && readStep({ clause: printed.first, previous });
  const [slot] = usual?.slots ?? [];
  const disposition = readDisposition({ verb: printed?.verb?.text, terms: printed?.terms });
  if (!usual || !slot || usual.slots.length > 1 || slot.count !== 1 || slot.orDispositions || !disposition?.to) {
    return undefined;
  }
  const [other] = printed?.cards ? (readRevealedCards({ cards: printed.cards, previous: slot }) ?? []) : [slot];
  const isSame = JSON.stringify(other?.filter) === JSON.stringify(slot.filter);
  const { to, underFilter } = disposition;
  const choice = { to, ...(underFilter && { underFilter }), ...(!isSame && { filter: other?.filter }) };
  if (other && (isSame || isWithin({ narrow: other.filter, wide: slot.filter }))) {
    return { ...usual, slots: [{ ...slot, orDispositions: [choice] }] };
  }
  const isReversed =
    other && to !== "play" && slot.to === "play" && isWithin({ narrow: slot.filter, wide: other.filter });
  const isPlain = Object.keys(slot).every((key) => ["filter", "count", "to"].includes(key));
  return isReversed && isPlain
    ? { ...usual, slots: [{ ...other, ...disposition, orDispositions: [{ to: "play", filter: slot.filter }] }] }
    : undefined;
}

type WithinParams = { narrow: Filter; wide: Filter };

function isWithin({ narrow, wide }: WithinParams): boolean {
  const [traits, ...others] = narrow.nameOrTrait ?? [];
  const [texts, ...more] = wide.nameOrTrait ?? [];
  const isOnlyNamed = [narrow, wide].every((filter) => Object.keys(filter).join() === "nameOrTrait");
  const isListed = traits?.tokens.every((token) => texts?.tokens.includes(token)) ?? false;
  return isOnlyNamed && others.length + more.length === 0 && texts?.match === "text" && isListed;
}

type DispositionParams = { verb: string | undefined; terms: FoldedClause | undefined };

function readDisposition({ verb = "", terms }: DispositionParams): Disposition | undefined {
  return readFirstMatch({
    clause: terms ? { ...terms, text: terms.text.trim() } : { text: "", values: [], filters: [] },
    forms: dispositions[verb] ?? [],
  });
}

function readBudget(clause: FoldedClause): Slots | undefined {
  const printed = matchFoldedClause({ clause, pattern: budgeted });
  const [filter] = (printed?.cards ?? printed?.others)?.filters ?? [];
  const totalPlayCostBudget = getPrintedCount(printed?.limit ?? printed?.worth);
  return filter && totalPlayCostBudget !== undefined
    ? { slots: [{ filter, count: "all", to: "play", totalPlayCostBudget }], isOptional: true }
    : undefined;
}

function isPlayableSlot({ to, filter, orFilters = [], orDispositions }: Slot): boolean {
  const isOption = [filter, ...orFilters].map(({ kind }) => kind?.join() === "Option");
  if (to === "useOption") {
    return isOption.every(Boolean);
  }
  const mayBeOption = [filter, ...orFilters].some(({ kind }) => kind?.includes("Option"));
  return to !== "play" || orDispositions !== undefined || !mayBeOption;
}

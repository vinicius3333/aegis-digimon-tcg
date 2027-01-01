import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPaidSelf } from "#api/customCards/suggestion/printed/readPaidSelf";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const permanents = String.raw`(?<cards># (?:of (?:your opponent's|their|your) )?\{cards\})`;
const destination = "to (?:the bottom of (?:the|your) deck|(?<hand>hand))";
const paidVerbs: Readonly<Record<string, Cost["kind"]>> = {
  suspending: "suspend",
  unsuspending: "unsuspend",
  deleting: "deleteOwn",
};

const forms: readonly PrintedForm<Cost>[] = [
  [
    new RegExp(
      `^(?<verb>suspending|unsuspending|deleting) (?:(?<self>this .+)|(?<upTo>up to )?${permanents}(?: on the field)?)$`,
    ),
    ({ verb, self, upTo, cards }) => {
      const kind = paidVerbs[verb?.text ?? ""];
      const target = self ? readPaidSelf(self) : readPrintedTarget({ clause: cards });
      return kind && target && (!upTo || kind === "suspend")
        ? { kind, target: { ...target, ...(upTo && { upTo: true }) } }
        : undefined;
    },
  ],
  [
    /^unsuspending (?<first># of your \{cards\}) and (?<second># of your \{cards\})$/,
    ({ first, second }) => {
      const targets = [first, second]
        .map((cards) => readPrintedTarget({ clause: cards }))
        .filter((target) => target?.count === 1);
      return targets.length === 2
        ? {
            kind: "unsuspendNamed",
            targets: targets.map((target) => ({ ...target, filter: { ...target?.filter, suspended: true } }) as Target),
          }
        : undefined;
    },
  ],
  [
    /^playing (?<cards># \{cards\}) from the chosen (?<host>\{cards\})'s digivolution cards$/,
    ({ cards, host }, subject) => {
      const [filter] = cards?.filters ?? [];
      const isChosen = subject?.fromSelectionRef && JSON.stringify(host?.filters[0]) === '{"kind":["Digimon"]}';
      return isChosen && filter && isFieldFilter(filter) && getPrintedCount(cards) === 1
        ? { kind: "playFromDigivolutionCards", hostTarget: subject, target: { filter, count: 1 } }
        : undefined;
    },
  ],
  [
    /^(?<un>un)?suspending it$/,
    ({ un }, subject) => (subject?.isSelf ? { kind: un ? "unsuspend" : "suspend", target: subject } : undefined),
  ],
  [
    /^suspending this (?<self>digimon|tamer) and (?<cards># of your \{cards\})$/,
    ({ self, cards }) => {
      const target = readPrintedTarget({ clause: cards });
      const { kind, excludeSelf } = target?.filter ?? {};
      const isOther = excludeSelf || (kind && !kind.some((other) => other.toLowerCase() === self?.text));
      return target && isOther
        ? {
            kind: "compound",
            costs: [
              { kind: "suspend", target: selfTarget },
              { kind: "suspend", target },
            ],
          }
        : undefined;
    },
  ],
  [
    new RegExp(`^returning (?:(?<self>this .+?)|${permanents}) ${destination}$`),
    ({ self, cards, hand }) => {
      const target = self ? readPaidSelf(self) : readReturned(cards);
      return target && { kind: "return", target, to: hand ? "hand" : "deckBottom" };
    },
  ],
  [
    /^deleting (?<count>#) (?<owner>of your )?tokens?(?: or (?<cards>(?:# of your )?\{cards\})(?: trait)?)?$/,
    ({ count: printed, owner, cards }) => {
      const count = getPrintedCount(printed);
      const { excludeSelf, ...filter } = cards?.filters[0] ?? {};
      const isEven = (getPrintedCount(cards) ?? count) === count;
      return count === undefined || !isEven || (cards && (!owner || !isFieldFilter(filter)))
        ? undefined
        : {
            kind: "deleteOwn",
            target: {
              filter: {
                controller: owner ? "mine" : "any",
                ...(excludeSelf && { excludeSelf }),
                ...(cards ? { or: [{ isToken: true }, filter] } : { isToken: true }),
              },
              count,
            },
          };
    },
  ],
  [
    /^returning the top (?:stacked )?card of (?<cards># of your \{cards\}) to hand$/,
    ({ cards }) => {
      const target = readPrintedTarget({ clause: cards });
      return target && { kind: "return", target: markTopCard(target), to: "hand" };
    },
  ],
  [
    /^trashing (?:this digimon's|(?<its>its)) top stacked card$/,
    ({ its }, subject) => (its && !subject?.isSelf ? undefined : { kind: "trash", target: markTopCard(selfTarget) }),
  ],
  [
    /^trashing the top (?:stacked )?card of (?<cards># of your \{cards\})$/,
    ({ cards }) => {
      const target = readPrintedTarget({ clause: cards });
      return target && { kind: "trash", target: markTopCard(target) };
    },
  ],
  [
    /^trashing # of your (?<cards>\{cards\}) in (?:the|your) breeding area$/,
    ({ all, cards }) => {
      const isWholeArea = getPrintedCount(all) === 1 && JSON.stringify(cards?.filters[0]) === '{"kind":["Digimon"]}';
      return isWholeArea ? { kind: "trashBreeding" } : undefined;
    },
  ],
];

export function readFieldCost({ clause, subject }: { clause: FoldedClause; subject?: Target }): Cost | undefined {
  return readFirstMatch({ clause, forms, subject });
}

function readReturned(cards: FoldedClause | undefined): Target | undefined {
  const { excludeSelf, suspended } = cards?.filters[0] ?? {};
  const isOnField = cards?.text.includes("of ") || excludeSelf || suspended !== undefined;
  return isOnField ? readPrintedTarget({ clause: cards }) : undefined;
}

function markTopCard(target: Target): Target {
  return { ...target, filter: { ...target.filter, zone: "battleArea" }, topCardOnly: true };
}

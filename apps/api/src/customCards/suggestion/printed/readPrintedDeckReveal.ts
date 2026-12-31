import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { RevealAddAction } from "@aegis/shared/effects/ir/actions/reveal";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const rest = String.raw`\.(?:(?<trash>trash (?:the rest|the remaining cards))|return the rest to the (?<end>top|bottom) of the deck)$`;
const opening = "^reveal the top # cards? of your deck\\.";
const added = new RegExp(
  String.raw`${opening}(?<choice>you may )?add (?<first># \{cards\})(?: and (?<second># \{cards\}))? among them to hand${rest}`,
);
const played = new RegExp(
  String.raw`${opening}you may play (?<cards># \{cards\}) among them without paying the cost${rest}`,
);
const searched =
  /^(?<choice>you may )?search your security stack for (?<cards># \{cards\})(?:,reveal it,)? ?and add it to hand\.(?:then,)?shuffle your security stack$/;

type Slot = RevealAddAction["add"][number];

export function readPrintedDeckReveal(clause: FoldedClause): Action[] | undefined {
  const found = matchFoldedClause({ clause, pattern: searched });
  if (found) {
    const slot = readSlot({ cards: found.cards, to: "hand" });
    return slot?.count === 1
      ? [
          {
            kind: "Search",
            controller: "mine",
            filter: { ...slot.filter, zone: "security", controller: "mine" },
            count: 1,
            to: "hand",
            searchZone: "security",
            ...(found.choice && { optional: true }),
          },
          { kind: "SecurityManipulation", op: "shuffle", controller: "mine" },
        ]
      : undefined;
  }
  const kept = matchFoldedClause({ clause, pattern: added });
  const entered = kept ?? matchFoldedClause({ clause, pattern: played });
  const [revealCount] = clause.values;
  if (!entered || typeof revealCount !== "number" || revealCount < 1) {
    return undefined;
  }
  const isOptional = !kept || kept.choice !== undefined;
  const slots = kept
    ? [kept.first, ...(kept.second ? [kept.second] : [])].map((cards) => readSlot({ cards, to: "hand" }))
    : [readSlot({ cards: entered.cards, to: "play" })];
  const add = slots.filter((slot) => slot !== undefined);
  return add.length === slots.length
    ? [
        {
          kind: "RevealAdd",
          revealCount,
          add: add.map((slot) => ({ ...slot, ...(isOptional && { optional: true }) })),
          rest: getRest(entered.end?.text),
        },
      ]
    : undefined;
}

function readSlot({ cards, to }: { cards: FoldedClause | undefined; to: Slot["to"] }): Slot | undefined {
  const [count] = cards?.values ?? [];
  const [filter] = cards?.filters ?? [];
  const isPlayable = to !== "play" || !filter?.kind?.includes("Option");
  return filter && typeof count === "number" && count > 0 && isPlayable ? { filter, count, to } : undefined;
}

function getRest(end: string | undefined): RevealAddAction["rest"] {
  if (end === undefined) {
    return "trash";
  }
  return end === "top" ? "deckTop" : "deckBottom";
}

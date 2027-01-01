import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import { isPermanentFilter } from "#api/customCards/suggestion/isPermanentFilter";

type Params = { text: string; values: readonly ClauseValue[]; filter: Filter };

const returned =
  /^(?<optional>you may )?(?:place|return) (?:(?<all>all(?: of)?)|(?<upTo>up to )?# of) (?<owner>your opponent's|your) \{cards\} (?:at|to) (?:hand|the (?<deckEnd>top|bottom) of the deck)(?<order> in any order)?$/;

export function readPrintedReturn({ text, values, filter }: Params): Action | undefined {
  const printed = returned.exec(text)?.groups;
  const count = printed?.all ? "all" : values[0];
  const isCounted = count === "all" ? values.length === 0 : typeof count === "number" && count > 0;
  if (!printed || !isCounted || !isPermanentFilter(filter)) {
    return undefined;
  }
  const { optional, upTo, owner, deckEnd, order } = printed;
  const isOrdered = deckEnd !== undefined && (order !== undefined || (count !== "all" && !upTo && Number(count) > 1));
  return {
    kind: "Return",
    target: {
      count: count === "all" ? count : Number(count),
      filter: { ...filter, controller: owner === "your" ? "mine" : "opponent" },
      ...(upTo && { upTo: true }),
    },
    to: deckEnd === undefined ? "hand" : deckEnd === "top" ? "deckTop" : "deckBottom",
    ...(isOrdered && { order: "any" }),
    ...(optional && { optional: true }),
  };
}

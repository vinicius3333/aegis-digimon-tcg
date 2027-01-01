import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

const decks = "(?:(?:the|their) )?(?:(?:owner's|owners') )?decks?";

export const trashReturnForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(
      `^return all (?<first>\\{cards\\}) and (?:all )?(?<second>\\{cards\\}) (?:from|in) both players' trash(?:es)? to the (?<end>top|bottom) of ${decks}$`,
    ),
    ({ first, second, end }) => {
      const [filter] = first?.filters ?? [];
      const [other] = second?.filters ?? [];
      return filter && other
        ? {
            kind: "Return",
            target: {
              filter: { ...filter, controller: "any", zone: "trash" },
              orFilters: [{ ...other, controller: "any", zone: "trash" }],
              count: "all",
            },
            to: end?.text === "top" ? "deckTop" : "deckBottom",
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^return all (?:(?<cards>\\{cards\\})|cards) (?:from|in) your or your opponent's trash to the (?<end>top|bottom) of ${decks}$`,
    ),
    ({ cards, end }) => {
      const filter: Filter = { ...cards?.filters[0], zone: "trash" };
      const to = end?.text === "top" ? ("deckTop" as const) : ("deckBottom" as const);
      return {
        kind: "Modal",
        choose: 1,
        options: (["mine", "opponent"] as const).map((controller) => [
          { kind: "Return", target: { filter: { ...filter, controller }, count: "all" }, to },
        ]),
      };
    },
  ],
];

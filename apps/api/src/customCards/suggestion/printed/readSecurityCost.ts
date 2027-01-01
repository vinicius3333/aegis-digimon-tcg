import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const oneCard =
  "(?:your (?<end>top or bottom|top|bottom) security card|the (?<side>top or bottom|top|bottom) card of your security stack)";

const forms: readonly PrintedForm<Cost>[] = [
  [
    /^trashing (?:your top (?<count># )?security cards?|the top (?:(?<more># )?cards|card) of your security stack)$/,
    ({ count, more }) => ({
      kind: "trash",
      target: {
        filter: { controller: "mine", zone: "security", position: "top" },
        count: getPrintedCount(count ?? more) ?? 1,
      },
    }),
  ],
  [
    new RegExp(`^trashing ${oneCard}$`),
    ({ end, side }) => {
      const isBottom = (end ?? side)?.text === "bottom";
      return {
        kind: "trash",
        target: {
          filter: { controller: "mine", zone: "security", position: isBottom ? "bottom" : "top" },
          count: 1,
          ...(!isBottom && { orFilters: [{ controller: "mine", zone: "security", position: "bottom" }] }),
        },
      };
    },
  ],
  [/^trashing both players' top security cards?$/, () => ({ kind: "trashBothSecurityTop" })],
  [
    new RegExp(`^(?:adding|returning) ${oneCard} to hand$`),
    ({ end, side }) => {
      const place = (end ?? side)?.text;
      return {
        kind: "securityToHand",
        controller: "mine",
        count: 1,
        ...(place !== "top" && { position: place === "bottom" ? "bottom" : "choice" }),
      };
    },
  ],
  [
    /^returning (?:your top security card|the top card of your security stack) to the (?<end>top|bottom) of (?:the|your) deck$/,
    ({ end }) => ({
      kind: "return",
      target: { filter: { controller: "mine", zone: "security", position: "top" }, count: 1 },
      to: end?.text === "top" ? "deckTop" : "deckBottom",
    }),
  ],
  [
    /^flipping your top face-up security card face down$/,
    () => ({
      kind: "flipSecurity",
      target: { filter: { zone: "security", controller: "mine", position: "top", faceUp: true }, count: 1 },
    }),
  ],
  [/^flipping this card face down$/, () => ({ kind: "flipSelfSecurity" })],
];

export function readSecurityCost(clause: FoldedClause): Cost | undefined {
  return readFirstMatch({ clause, forms });
}

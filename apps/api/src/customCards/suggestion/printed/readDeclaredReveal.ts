import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const declared =
  /^declare (?:#|a) card (?<word>category|type)\.(?:then,)?reveal the top card of your deck\.if (?:it's|it is|it has|that card is|that card has|the revealed card is) (?:of )?the declared (?:category|type),add (?:it|that card) to hand(?:\.(?:otherwise,|if not,|if it isn't,)?(?<end>trash it|(?:return|place) it (?:to|at|on) the (?:top|bottom) of (?:your|the) deck))?$/;
const categories = ["Digimon", "Tamer", "Option"] as const;

export function readDeclaredReveal(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: declared });
  if (!printed || clause.values.some((count) => count !== 1)) {
    return undefined;
  }
  const end = printed.end?.text ?? "";
  const returned = end.includes("bottom") ? "deckBottom" : "deckTop";
  const rest = end.startsWith("trash") ? "trash" : returned;
  return [
    {
      kind: "Modal",
      choose: 1,
      labels: [...categories],
      options: categories.map((category) => [
        { kind: "RevealAdd", revealCount: 1, add: [{ filter: { kind: [category] }, count: 1, to: "hand" }], rest },
      ]),
    },
  ];
}

import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readNextDigivolution } from "#api/customCards/suggestion/printed/readNextDigivolution";

const digivolvedCard = "digivolvedDigimon";
const evolved = String.raw`(?:the|that) (?<cards>\{cards\})(?: (?:that )?digivolved (?:by|with) this effect)?`;
const consumed = new RegExp(
  `^(?<reduction>the next time [^.]{1,200})\\.at the end of the turn,(?:(?<deleted>delete ${evolved.replace("cards>", "first>")})|return ${evolved} to (?:(?<hand>hand)|the (?<end>top|bottom) of (?:(?:the|its) )?(?:owner's )?deck))$`,
);

export function readConsumedReduction(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: consumed });
  const reduction = printed?.reduction && readNextDigivolution(printed.reduction);
  const isDigimon = JSON.stringify((printed?.cards ?? printed?.first)?.filters) === '[{"kind":["Digimon"]}]';
  if (!printed || reduction?.kind !== "CostModifier" || reduction.amount === null || !isDigimon) {
    return undefined;
  }
  const target: Target = { filter: {}, count: 1, fromSelectionRef: digivolvedCard };
  const place = printed.end?.text === "top" ? "deckTop" : "deckBottom";
  return {
    ...reduction,
    consumeBindAs: digivolvedCard,
    onConsume: [
      printed.deleted ? { kind: "Delete", target } : { kind: "Return", target, to: printed.hand ? "hand" : place },
    ],
  };
}

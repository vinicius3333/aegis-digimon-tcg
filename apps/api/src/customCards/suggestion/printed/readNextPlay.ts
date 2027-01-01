import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const cards = String.raw`(?:an? |# )?(?<cards>\{cards\})`;
const player = "(?:you (?:would )?)?";

const forms: readonly PrintedForm<Action>[] = [
  new RegExp(
    `^(?:reduce|decrease) (?:the )?(?:play |memory )?cost of the next ${cards} ${player}play this turn by (?<amount>#)$`,
  ),
  new RegExp(`^(?:the )?next ${cards} ${player}play this turn costs (?<amount>#) less(?: memory| to play)?$`),
  new RegExp(
    `^the (?:play )?cost of the next ${cards} ${player}play this turn is (?:reduced|decreased) by (?<amount>#)$`,
  ),
  new RegExp(
    `^the next time ${player}play ${cards} this turn,(?:reduce|decrease) (?:the|its) (?:play |memory )?cost by (?<amount>#)$`,
  ),
].map((pattern) => [pattern, readDiscount]);

export function readNextPlay(clause: FoldedClause): Action | undefined {
  return readFirstMatch({ clause, forms });
}

function readDiscount({ cards: played, amount }: Record<string, FoldedClause | undefined>): Action | undefined {
  const [filter] = played?.filters ?? [];
  const reduction = amount?.values.at(-1);
  return filter && isFieldFilter(filter) && typeof reduction === "number"
    ? {
        kind: "Replacement",
        event: "wouldBePlayed",
        mode: "reduceCost",
        amount: reduction,
        sourceFilter: { ...filter, controller: "mine" },
        duration: "forTheTurn",
        consumeOnActivate: true,
      }
    : undefined;
}

import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const ledSource =
  /^from (?<source>hand|trash|hand or trash|this digimon's digivolution cards),(?<verb>(?:you may )?(?:place|return|trash) )(?<cards>(?:up to )?# (?:\{cards\}|cards?))(?<rest> (?:to|under|as) .+)$/;

export function restateLedSource(clause: FoldedClause): FoldedClause | undefined {
  const { source, verb, cards, rest } = matchFoldedClause({ clause, pattern: ledSource }) ?? {};
  return source && verb && cards && rest
    ? { ...clause, text: `${verb.text}${cards.text} from ${source.text}${rest.text}` }
    : undefined;
}

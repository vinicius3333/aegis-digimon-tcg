import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const ledPlay =
  /^from (?<source>hand|trash|hand or trash) and without paying the cost,(?<verb>you may play )(?<cards>[^.,]+?)(?: from \k<source> without paying the cost)?$/;
const ledSource =
  /^from (?<source>hand|trash|hand or trash|this digimon's digivolution cards),(?<verb>(?:you may )?(?:place|return|trash) )(?<cards>(?:up to )?# (?:\{cards\}|cards?))(?<rest> (?:to|under|as) .+)$/;

export function restateLedSource(clause: FoldedClause): FoldedClause | undefined {
  const play = matchFoldedClause({ clause, pattern: ledPlay });
  if (play?.source && play.verb && play.cards) {
    return {
      ...clause,
      text: `${play.verb.text}${play.cards.text} from ${play.source.text} without paying the cost`,
    };
  }
  const { source, verb, cards, rest } = matchFoldedClause({ clause, pattern: ledSource }) ?? {};
  return source && verb && cards && rest
    ? { ...clause, text: `${verb.text}${cards.text} from ${source.text}${rest.text}` }
    : undefined;
}

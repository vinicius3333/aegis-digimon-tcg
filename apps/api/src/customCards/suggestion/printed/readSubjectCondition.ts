import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";

const facts =
  /^(?:it|they|that digimon|that tamer|(?:any|one) of (?:them|those digimon)) ?(?:(?:has|have) (?<look>.+?)|(?:is|are|'s|'re) (?:an? )?(?<state>.+?))(?: or (?:is|are) (?<other>.+))?$/;

type Params = { clause: FoldedClause; isAttacker?: boolean; boundRef?: string };

export function readSubjectCondition({ clause, isAttacker, boundRef }: Params): Condition | undefined {
  const printed = matchFoldedClause({ clause, pattern: facts });
  if (!printed) {
    return undefined;
  }
  const { look, state, other } = printed;
  const main = look ? readLook(look) : readState(state);
  const alternative = readState(other);
  if (!main || (other && !alternative)) {
    return undefined;
  }
  const filters = alternative ? [main, alternative] : [main];
  const conditions = filters.map((filter): Condition => {
    if (boundRef) {
      return { kind: "anyHas", filter: { ...filter, boundRef } };
    }
    return isAttacker
      ? { kind: "triggerAttackerMatchesFilter", filter: { ...filter, controller: "any" } }
      : { kind: "triggerSubjectMatchesFilter", filter };
  });
  const [single] = conditions;
  return conditions.length > 1 ? { kind: "anyOf", conditions } : single;
}

function readLook(look: FoldedClause): Filter | undefined {
  const nameOrTrait = readCardLook(look);
  return nameOrTrait ? { nameOrTrait } : readFacts({ template: `a digimon with ${look.text}`, values: look.values });
}

function readState(state: FoldedClause | undefined): Filter | undefined {
  const [printed] = state?.filters ?? [];
  if (!state || printed) {
    return state?.text === "{cards}" ? printed : undefined;
  }
  return readFacts({ template: `a ${state.text} digimon`, values: state.values });
}

type FactParams = { template: string; values: FoldedClause["values"] };

function readFacts({ template, values }: FactParams): Filter | undefined {
  const described = foldClause({ template, values: [...values] });
  const [filter] = described.filters;
  if (described.text !== "a {cards}" || !filter) {
    return undefined;
  }
  const { kind: _, ...stated } = filter;
  return Object.keys(stated).length > 0 ? stated : undefined;
}

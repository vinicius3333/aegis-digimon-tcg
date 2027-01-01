import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getSelfLook } from "#api/customCards/suggestion/printed/getSelfLook";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const described = /^this (?<cards>\{cards\}) (?<event>[a-z].+)$/;

export function readDescribedEvent(clause: FoldedClause): { condition: Condition; event: FoldedClause } | undefined {
  const { cards, event } = matchFoldedClause({ clause, pattern: described }) ?? {};
  const { kind, nameOrTrait, ...others } = cards?.filters[0] ?? {};
  const [look, ...rest] = nameOrTrait ?? [];
  const isDescribed = (!kind || kind.join() === "Digimon") && Object.keys(others).length === 0 && rest.length === 0;
  return look && event && isDescribed
    ? { condition: getSelfLook(look), event: { ...event, text: `this digimon ${event.text}` } }
    : undefined;
}

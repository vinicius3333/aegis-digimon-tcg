import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getSelfLook } from "#api/customCards/suggestion/printed/getSelfLook";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";

export function readSelfLook(look: FoldedClause | undefined): Condition | undefined {
  const conditions = readCardLook(look)?.map(getSelfLook);
  const [single] = conditions ?? [];
  return conditions && conditions.length > 1 ? { kind: "anyOf", conditions } : single;
}

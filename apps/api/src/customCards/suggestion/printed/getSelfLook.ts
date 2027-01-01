import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";

type Reference = NonNullable<Filter["nameOrTrait"]>[number];

export function getSelfLook({ tokens, match }: Reference): Condition {
  if (match === "name") {
    return { kind: "selfHasNameContaining", names: tokens };
  }
  if (match === "nameExact") {
    return { kind: "selfHasName", names: tokens };
  }
  const filter: Filter = { nameOrTrait: [{ tokens, match }] };
  return match === "text" ? { kind: "selfTopHasText", filter } : { kind: "selfHasTrait", filter };
}

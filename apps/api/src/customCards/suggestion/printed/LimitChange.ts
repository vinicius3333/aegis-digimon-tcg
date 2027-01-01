import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";

export type LimitChange = {
  attribute: "level" | "dp" | "playCost" | "paidCost" | "count" | "dpChange";
  amount: number;
  scaling?: Scaling;
  condition?: Condition;
};

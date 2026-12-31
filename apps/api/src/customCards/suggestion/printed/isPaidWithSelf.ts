import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";

export function isPaidWithSelf({ host, target }: Cost): boolean {
  return host === "self" || target?.filter.isSelfRef === true || target?.filter.hostFilter?.isSelfRef === true;
}

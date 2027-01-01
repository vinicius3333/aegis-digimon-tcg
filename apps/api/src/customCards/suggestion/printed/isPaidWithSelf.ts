import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";

export function isPaidWithSelf({ kind, host, target }: Cost): boolean {
  const isOwnStack = target?.filter.hostFilter?.isSelfRef === true;
  return kind === "attack" || host === "self" || target?.filter.isSelfRef === true || isOwnStack;
}

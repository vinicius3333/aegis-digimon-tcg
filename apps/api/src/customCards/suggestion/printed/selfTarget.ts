import type { Target } from "@aegis/shared/effects/ir/filters/filter";

export const selfTarget: Target = { filter: { isSelfRef: true }, count: 1, isSelf: true };

import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";

export type FoldedClause = { text: string; values: readonly ClauseValue[]; filters: readonly Filter[] };

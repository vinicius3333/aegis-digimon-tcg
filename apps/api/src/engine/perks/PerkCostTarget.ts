import type { CardKind, Seat } from "@aegis/shared/schema/enums";

export type PerkCostTarget = { seat: Seat; minLevel: number; kinds: readonly CardKind[] };

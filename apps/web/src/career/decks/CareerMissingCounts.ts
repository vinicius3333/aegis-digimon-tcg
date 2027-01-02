import type { CareerCounts } from "@aegis/shared/career/CareerContracts";

export type CareerMissingCounts = { craftable: CareerCounts; unavailable: CareerCounts; hasRestrictions: boolean };

import type { CareerCounts, CareerState } from "#shared/career/CareerContracts";

export type RoguelikeClaimResult = {
  state: CareerState;
  prize: { bits: number; data: number; packs: CareerCounts };
};

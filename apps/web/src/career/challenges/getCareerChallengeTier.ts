import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type { CareerChallengeProgress } from "@aegis/shared/career/CareerChallengeProgress";

export type CareerChallengeTier = { target: number; bits: number; packs: number };

export function getCareerChallengeTier({
  challenge,
  claimed,
}: CareerChallengeProgress): CareerChallengeTier | undefined {
  return Object.values(CareerChallenge).find(({ value }) => value === challenge)?.tiers[claimed];
}

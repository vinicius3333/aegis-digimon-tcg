import type { CareerChallengeProgress } from "@aegis/shared/career/CareerChallengeProgress";
import { getCareerChallengeTier } from "@/career/challenges/getCareerChallengeTier";

export function hasCareerChallengeReward(progress: CareerChallengeProgress): boolean {
  const tier = getCareerChallengeTier(progress);
  return tier !== undefined && progress.amount >= tier.target;
}

import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type { CareerChallengeProgress } from "@aegis/shared/career/CareerChallengeProgress";
import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import type { CareerProfileRecord } from "#api/career/careerRecords";

type Params = {
  goals: readonly string[];
  collection: Pick<CareerCollection, "cards">;
  playerWins: number;
  claimed: CareerProfileRecord["challenges"];
};

export function getCareerChallengeProgress({
  goals,
  collection,
  playerWins,
  claimed,
}: Params): CareerChallengeProgress[] {
  const amounts: Record<CareerChallenge, number> = {
    [CareerChallenge.STARS.value]: goals.length,
    [CareerChallenge.COLLECTION.value]: Object.keys(collection.cards).length,
    [CareerChallenge.PLAYER_WINS.value]: playerWins,
  };
  return Object.values(CareerChallenge).map(({ value }) => ({
    challenge: value,
    amount: amounts[value],
    claimed: claimed[value] ?? 0,
  }));
}

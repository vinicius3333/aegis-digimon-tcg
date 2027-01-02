import { careerAreas } from "@aegis/shared/career/careerAreas";
import type { CareerBattleReward } from "@aegis/shared/career/CareerContracts";
import type { AccountStore } from "#api/accounts/AccountStore";

type Params = { accounts: AccountStore; accountId: string; except?: string };

export async function completeCareerJourney({ accounts, accountId, except }: Params): Promise<void> {
  const rivals = careerAreas.flatMap(({ foes }) => foes).filter(({ id }) => id !== except);
  const params = [accountId];
  const rows = rivals.map(({ id: foeId }) => {
    const matchId = `victory-${foeId}`;
    const reward: CareerBattleReward = {
      matchId,
      foeId,
      won: true,
      firstWin: true,
      goalMet: false,
      bits: 0,
      packs: {},
    };
    const end = params.push(matchId, foeId, JSON.stringify(reward));
    return `($1, $${end - 2}, $${end - 1}, true, false, $${end}, 0)`;
  });
  await accounts.pool.query(
    `INSERT INTO career_battles (account_id, match_id, foe_id, won, goal_met, reward, played_at) VALUES ${rows.join(",")}`,
    params,
  );
}

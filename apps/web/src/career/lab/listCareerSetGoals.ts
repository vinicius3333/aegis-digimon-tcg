import type { CareerCounts, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { getCardDefinition } from "@aegis/shared/cards/registry";

type Params = Pick<CareerProfile, "starters" | "victories"> & { owned: CareerCounts; copies: number };

type SetGoal = { set: string; total: number; missing: number; cost: number; cards: CareerCounts };

export function listCareerSetGoals({ starters, victories, owned, copies }: Params): SetGoal[] {
  const goals = new Map<string, SetGoal>();
  for (const cardId of getCareerCraftableCards({ starters, victories })) {
    const card = getCardDefinition(cardId);
    const price = getCareerCraftCost({ cardId });
    if (!card || price === undefined) {
      continue;
    }
    const { set } = card;
    const goal: SetGoal = goals.get(set) ?? { set, total: 0, missing: 0, cost: 0, cards: {} };
    const target = Math.min(copies, card.maxCountInDeck);
    const amount = target - (owned[cardId] ?? 0);
    goal.total += target;
    if (amount > 0) {
      goal.cards[cardId] = amount;
      goal.missing += amount;
      goal.cost += price * amount;
    }
    goals.set(set, goal);
  }
  return [...goals.values()].sort((a, b) => a.set.localeCompare(b.set, "en", { numeric: true }));
}

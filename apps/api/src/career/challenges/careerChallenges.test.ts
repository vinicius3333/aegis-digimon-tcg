import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { afterEach, beforeEach, expect, it } from "vitest";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { addCareerCards } from "#api/career/trades/addCareerCards.fixture";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

let accounts: AccountStore;
let store: CareerStore;
let accountId: string;

beforeEach(async () => {
  accounts = new AccountStore(createMemoryPool());
  store = new CareerStore(accounts, { now: () => careerLeagueCalendar.startsAt + 60_000, random: () => 0 });
  accountId = (await accounts.accountForIdentity("discord", "tamer", "Tamer")).id;
  await store.start({ accountId, starter: CareerStarter.AGUMON.value });
});

afterEach(() => accounts.close());

async function readProfile() {
  return (await store.getState(accountId)).profile!;
}

function claim(challenge: unknown, tier: unknown) {
  return store.claimChallenge({ accountId, challenge, tier });
}

async function earnStars(count: number) {
  await completeCareerJourney({ accounts, accountId });
  await accounts.pool.query("UPDATE career_battles SET goal_met=true WHERE account_id=$1 AND foe_id=ANY($2::text[])", [
    accountId,
    careerRivalIds.slice(0, count),
  ]);
}

async function recordPlayerWin({ id, paid = true, outcome = "win" }: { id: number; paid?: boolean; outcome?: string }) {
  await accounts.pool.query(
    `INSERT INTO career_player_matches (account_id,match_id,opponent_id,kind,outcome,paid,reward,played_at)
     VALUES ($1,$2,NULL,'friend',$3,$4,$5,$6)`,
    [accountId, `match-${id}`, outcome, paid, JSON.stringify({ matchId: `match-${id}` }), id],
  );
}

it("counts stars, different cards and paid wins against players", async () => {
  await earnStars(3);
  await addCareerCards({ accounts, accountId, printings: { "BT4-011": 1, "BT4-011_P1": 2 } });
  await recordPlayerWin({ id: 1 });
  await recordPlayerWin({ id: 2, paid: false });
  await recordPlayerWin({ id: 3, outcome: "loss" });
  const { challenges, lastMatch, collection } = await readProfile();
  const starterCards = CareerStarter.AGUMON.main.length + CareerStarter.AGUMON.eggs.length;
  expect(collection.alternateArts).toEqual({ "BT4-011_P1": 2 });
  expect(challenges).toEqual([
    { challenge: "stars", amount: 3, claimed: 0 },
    { challenge: "collection", amount: starterCards + 1, claimed: 0 },
    { challenge: "player-wins", amount: 1, claimed: 0 },
  ]);
  expect(lastMatch).toEqual({ matchId: "match-3" });
});

it("pays each tier once, in order, and only when its target is reached", async () => {
  await earnStars(15);
  const stars = CareerChallenge.STARS.value;
  const before = await readProfile();
  await expect(claim(stars, 1)).rejects.toThrow("collection-changed");
  await claim(stars, 0);
  await expect(claim(stars, 0)).rejects.toThrow("collection-changed");
  const first = await readProfile();
  expect(first.bits).toBe(before.bits + 500);
  expect(first.collection.packs).toEqual(before.collection.packs);
  await claim(stars, 1);
  await expect(claim(stars, 2)).rejects.toThrow("locked");
  const second = await readProfile();
  const countPacks = (packs: Record<string, number>) => Object.values(packs).reduce((sum, count) => sum + count, 0);
  expect(second.bits).toBe(before.bits + 1500);
  expect(countPacks(second.collection.packs)).toBe(countPacks(before.collection.packs) + 1);
  expect(second.challenges[0]).toEqual({ challenge: stars, amount: 15, claimed: 2 });
});

it("keeps the claimed tiers after another change to the profile", async () => {
  await recordPlayerWin({ id: 1 });
  await claim(CareerChallenge.PLAYER_WINS.value, 0);
  await store.buyPacks({ accountId, productId: "BT5", amount: 1 });
  const { bits, challenges } = await readProfile();
  expect(bits).toBe(0);
  expect(challenges.map(({ claimed }) => claimed)).toEqual([0, 0, 1]);
});

it("refuses unknown challenges and malformed tiers", async () => {
  await earnStars(42);
  const stars = CareerChallenge.STARS.value;
  for (const [challenge, tier] of [
    ["constructor", 0],
    [undefined, 0],
    [stars, "0"],
    [stars, -1],
    [stars, 0.5],
    [stars, 4],
    [stars, undefined],
  ]) {
    await expect(claim(challenge, tier)).rejects.toThrow("invalid");
  }
  for (const tier of [0, 1, 2, 3]) {
    await claim(stars, tier);
  }
  expect((await readProfile()).challenges[0]).toEqual({ challenge: stars, amount: 42, claimed: 4 });
});

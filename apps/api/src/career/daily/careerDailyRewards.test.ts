import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerBattleStore } from "#api/career/CareerBattleStore";
import { CareerStore } from "#api/career/CareerStore";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { CareerFriendStore } from "#api/career/players/CareerFriendStore";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

type BattleParams = Partial<Parameters<CareerBattleStore["recordBattle"]>[0]> & { foeId: string };

const dayMs = 24 * 60 * 60 * 1000;
const fullGame = careerEconomy.lossMinimumTurns;
const { easyMissionBits, mediumMissionBits, hardMissionBits, missionTurns, missionSecurity } = careerEconomy;

let accounts: AccountStore;
let career: CareerStore;
let battles: CareerBattleStore;
let accountId: string;
let clock: number;
let matchCount: number;

beforeEach(async () => {
  matchCount = 0;
  goToDay(0);
  accounts = new AccountStore(createMemoryPool());
  const options = { now: () => ++clock, random: () => 0 };
  career = new CareerStore(accounts, options);
  battles = new CareerBattleStore(accounts, options);
  accountId = (await accounts.accountForIdentity("discord", "tamer", "Tamer")).id;
  await career.start({ accountId, starter: CareerStarter.AGUMON.value });
});

afterEach(() => accounts.close());

function goToDay(day: number): void {
  clock = Date.UTC(2026, 11, 21) + day * dayMs;
}

async function readProfile(id = accountId): Promise<CareerProfile> {
  return (await career.getState(id)).profile!;
}

async function fight(params: BattleParams) {
  await battles.recordBattle({
    accountId,
    matchId: `match-${++matchCount}`,
    won: true,
    mainDeck: getCareerFoeDeck({ foeId: "agumon" }).mainDeck,
    turnCount: 20,
    securityCount: 0,
    ...params,
  });
  return (await readProfile()).lastReward!;
}

describe("daily missions", () => {
  beforeEach(() => completeCareerJourney({ accounts, accountId }));

  it("pays each mission of the day once, by its difficulty", async () => {
    goToDay(3);
    const { bits } = await readProfile();
    const first = await fight({ foeId: "greymon", securityCount: missionSecurity });
    expect(first.missionBits).toBe(easyMissionBits + mediumMissionBits);
    const second = await fight({ foeId: "greymon", securityCount: missionSecurity });
    expect(second.missionBits).toBe(hardMissionBits);
    const third = await fight({ foeId: "greymon", securityCount: missionSecurity });
    expect(third.missionBits).toBeUndefined();
    const profile = await readProfile();
    expect(profile.bits).toBe(bits + first.bits + second.bits + third.bits);
    expect(profile.missions).toEqual([
      { mission: "first-win", progress: 1, paid: true },
      { mission: "safe-win", progress: 1, paid: true },
      { mission: "two-bosses", progress: 2, paid: true },
    ]);
  });

  it("keeps the Bits of a mission finished just before midnight and starts the next set from zero", async () => {
    goToDay(1);
    clock -= 10;
    const last = await fight({ foeId: "palmon", matchId: "late" });
    expect(last.missionBits).toBe(easyMissionBits);
    const paid = (await readProfile()).bits;
    goToDay(1);
    await fight({ foeId: "palmon", matchId: "late" });
    const { bits, missions } = await readProfile();
    expect(bits).toBe(paid);
    expect(missions.map(({ mission, progress }) => [mission, progress])).toEqual([
      ["three-fights", 0],
      ["boss", 0],
      ["four-rivals", 0],
    ]);
    await fight({ foeId: "palmon" });
    expect((await readProfile()).missions.map(({ progress }) => progress)).toEqual([1, 0, 1]);
  });

  it("does not carry a streak over midnight", async () => {
    goToDay(1);
    clock -= 100;
    await fight({ foeId: "palmon" });
    await fight({ foeId: "palmon" });
    expect((await readProfile()).missions.at(-1)).toEqual({ mission: "win-streak", progress: 2, paid: false });
    goToDay(1);
    expect((await fight({ foeId: "palmon" })).missionBits).toBeUndefined();
  });

  it("breaks a streak on a loss", async () => {
    await fight({ foeId: "palmon" });
    await fight({ foeId: "palmon" });
    await fight({ foeId: "palmon", won: false });
    expect((await fight({ foeId: "palmon" })).missionBits).toBeUndefined();
    await fight({ foeId: "palmon" });
    expect((await fight({ foeId: "palmon" })).missionBits).toBe(hardMissionBits);
  });

  it("pays a mission that a lost fight finishes, and ignores fights given up in the first turns", async () => {
    goToDay(1);
    await fight({ foeId: "palmon", won: false, turnCount: fullGame - 1 });
    await fight({ foeId: "palmon", won: false, turnCount: fullGame });
    await fight({ foeId: "palmon", won: false, turnCount: fullGame });
    const third = await fight({ foeId: "palmon", won: false, turnCount: fullGame });
    expect(third).toMatchObject({ missionBits: easyMissionBits, bits: careerEconomy.lossBits + easyMissionBits });
  });

  it("asks for different rivals, a quick win and bonus goals on the days that say so", async () => {
    goToDay(2);
    expect((await fight({ foeId: "agumon", turnCount: missionTurns + 1 })).missionBits).toBeUndefined();
    expect((await fight({ foeId: "agumon", turnCount: missionTurns })).missionBits).toBe(mediumMissionBits);
    expect((await fight({ foeId: "kunemon" })).missionBits).toBe(easyMissionBits);
    await fight({ foeId: "agumon", securityCount: 5 });
    await fight({ foeId: "agumon", securityCount: 5 });
    expect((await fight({ foeId: "agumon", securityCount: 5 })).missionBits).toBe(hardMissionBits);
  });

  it("counts paid matches against players and skips the ones over the pair limit", async () => {
    const rivalId = (await accounts.accountForIdentity("discord", "rival", "Rival")).id;
    await career.start({ accountId: rivalId, starter: CareerStarter.AGUMON.value });
    const friends = new CareerFriendStore(accounts, { now: () => ++clock });
    const play = (matchId: string) =>
      friends.recordMatch({
        matchId,
        accountIds: [accountId, rivalId],
        winnerAccountId: accountId,
        turnCount: 20,
        winnerSecurityCount: missionSecurity,
      });
    goToDay(3);
    await play("one");
    const profile = await readProfile();
    const missionBits = easyMissionBits + mediumMissionBits;
    expect(profile.lastMatch).toMatchObject({ bits: careerEconomy.friendWinBits + missionBits, missionBits });
    expect((await readProfile(rivalId)).lastMatch!.missionBits).toBeUndefined();
    goToDay(4);
    for (const matchId of ["two", "three", "four", "five"]) {
      await play(matchId);
    }
    expect((await readProfile()).lastMatch).toMatchObject({ matchId: "five", isPaid: false, bits: 0 });
    expect((await readProfile()).missions.at(-1)).toEqual({ mission: "five-wins", progress: 3, paid: false });
  });
});

describe("the rival of the day", () => {
  beforeEach(() => completeCareerJourney({ accounts, accountId }));

  it("pays one booster for the first win of the day and only the usual prize after it", async () => {
    const { foeId } = (await readProfile()).dailyRival!;
    expect((await fight({ foeId, isDaily: true, won: false })).dailyPacks).toBeUndefined();
    const first = await fight({ foeId, isDaily: true });
    expect(first.dailyPacks).toBe(careerEconomy.dailyPacks);
    expect(Object.values(first.packs)).toEqual([careerEconomy.dailyPacks]);
    expect((await readProfile()).dailyRival!.isPaid).toBe(true);
    const second = await fight({ foeId, isDaily: true });
    expect(second).toMatchObject({ packs: {}, bits: first.bits - (first.missionBits ?? 0) });
    goToDay(1);
    expect((await readProfile()).dailyRival!.isPaid).toBe(false);
  });

  it("does not pay the booster for a normal rematch with the same rival", async () => {
    const { foeId } = (await readProfile()).dailyRival!;
    expect((await fight({ foeId })).dailyPacks).toBeUndefined();
    expect((await readProfile()).dailyRival!.isPaid).toBe(false);
  });

  it("opens only the rival and the rule of today", async () => {
    const profile = await readProfile();
    const { foeId, anomaly } = profile.dailyRival!;
    const deckId = profile.collection.decks[0]!.id;
    const prepare = (params: Partial<Parameters<CareerBattleStore["prepareDeck"]>[0]>) =>
      battles.prepareDeck({ accountId, foeId, deckId, dailyAnomaly: anomaly, ...params });
    expect(await prepare({})).toBeDefined();
    expect(await prepare({ foeId: foeId === "agumon" ? "palmon" : "agumon" })).toBeUndefined();
    expect(await prepare({ dailyAnomaly: anomaly === "brawl" ? "roulette" : "brawl" })).toBeUndefined();
    goToDay(1);
    expect(await prepare({})).toBeUndefined();
  });
});

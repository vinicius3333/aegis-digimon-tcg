import { afterEach, beforeEach, expect, it } from "vitest";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { getRoguelikePrize } from "@aegis/shared/roguelike/getRoguelikePrize";
import { roguelikePrizes } from "@aegis/shared/roguelike/roguelikePrizes";
import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import { holdsLegendary } from "@aegis/shared/roguelike/holdsLegendary";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { RoguelikeRunStatus } from "@aegis/shared/roguelike/RoguelikeRunStatus";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

type PlayParams = { won: boolean; matchId?: string; stake?: MatchStake; againstBot?: boolean; turnCount?: number };

const invalid = { code: "invalid" };

let accounts: AccountStore;
let career: CareerStore;
let tamerId: string;
let rivalId: string;
let clock: number;
let matches: number;

beforeEach(async () => {
  clock = Date.UTC(2026, 11, 21, 0, 1);
  matches = 0;
  accounts = new AccountStore(createMemoryPool());
  career = new CareerStore(accounts, { now: () => (clock += 1000), random: () => 0 });
  tamerId = (await accounts.accountForIdentity("discord", "tamer", "Tamer")).id;
  rivalId = (await accounts.accountForIdentity("discord", "rival", "Rival")).id;
  for (const accountId of [tamerId, rivalId]) {
    await career.start({ accountId, starter: CareerStarter.AGUMON.value });
  }
});

afterEach(() => accounts.close());

async function readRun(accountId = tamerId) {
  return (await career.getState(accountId)).profile!.roguelike;
}

async function prepare(accountId = tamerId) {
  if (accountId === rivalId && (await readRun(rivalId))?.status === RoguelikeRunStatus.FINISHED.value) {
    await career.roguelike.claim({ accountId });
  }
  if (!(await readRun(accountId))) {
    await career.roguelike.start({ accountId });
  }
  const { offer } = (await readRun(accountId))!;
  if (offer.length > 0) {
    await career.roguelike.choosePerk({ accountId, perk: offer[0] });
  }
  return (await career.roguelike.prepareSeat({ accountId }))!;
}

async function play({
  won,
  matchId = `match-${++matches}`,
  stake,
  againstBot = false,
  turnCount = careerEconomy.lossMinimumTurns,
}: PlayParams) {
  const own = { accountId: tamerId, runId: (await prepare(tamerId)).runId };
  const other = { accountId: rivalId, runId: (await prepare(rivalId)).runId };
  await career.roguelike.recordMatch({
    matchId,
    players: againstBot ? [own] : [own, other],
    winnerAccountId: won ? tamerId : againstBot ? null : rivalId,
    isDraw: false,
    stake: stake ?? (againstBot ? MatchStake.BOT.value : MatchStake.FULL.value),
    turnCount,
    winnerSecurityCount: 0,
  });
}

it("starts a run with three different perks to choose from and one run at a time", async () => {
  expect(await readRun()).toBeNull();
  await career.roguelike.start({ accountId: tamerId });
  const run = (await readRun())!;
  expect(run).toMatchObject({ status: "playing", wins: 0, hearts: roguelikeRules.hearts, perks: [] });
  expect(new Set(run.offer).size).toBe(roguelikeRules.offerSize);
  await expect(career.roguelike.start({ accountId: tamerId })).rejects.toMatchObject({ code: "already-owned" });
});

it("needs a started Career", async () => {
  const guest = (await accounts.accountForIdentity("discord", "guest", "Guest")).id;
  await expect(career.roguelike.start({ accountId: guest })).rejects.toMatchObject({ code: "not-started" });
});

it("only accepts an offered perk", async () => {
  await career.roguelike.start({ accountId: tamerId });
  expect(await career.roguelike.prepareSeat({ accountId: tamerId })).toBeUndefined();
  await expect(career.roguelike.choosePerk({ accountId: tamerId, perk: "free-win" })).rejects.toMatchObject(invalid);
  const { offer } = (await readRun())!;
  await career.roguelike.choosePerk({ accountId: tamerId, perk: offer[2] });
  expect(await career.roguelike.prepareSeat({ accountId: tamerId })).toMatchObject({ perks: [offer[2]] });
  await expect(career.roguelike.choosePerk({ accountId: tamerId, perk: offer[0] })).rejects.toMatchObject(invalid);
});

it("keeps a winning perk, drops a losing one and never carries more than two", async () => {
  await play({ won: true });
  const [first] = (await readRun())!.perks;
  await play({ won: true });
  const second = (await readRun())!.perks[1];
  expect((await readRun())!.perks).toEqual([first, second]);
  await play({ won: true });
  const third = (await readRun())!.perks[1];
  expect((await readRun())!.perks).toEqual([second, third]);
  await play({ won: false });
  const run = (await readRun())!;
  expect(run).toMatchObject({ wins: 3, hearts: 2, fullGames: 4, perks: [third], lastMatch: { won: false } });
  expect(run.lastMatch!.lostPerk).not.toBeNull();
  expect(run.offer).toHaveLength(roguelikeRules.offerSize);
});

it("offers a Legendary perk as the third choice from three wins on, until one is held", async () => {
  for (let win = 1; win < roguelikeRules.legendaryWins; win++) {
    await play({ won: true });
    expect(holdsLegendary((await readRun())!.offer)).toBe(false);
  }
  await play({ won: true });
  const { offer } = (await readRun())!;
  expect(offer.map((perk) => holdsLegendary([perk]))).toEqual([false, false, true]);
  await career.roguelike.choosePerk({ accountId: tamerId, perk: offer[2] });
  await play({ won: true });
  expect(holdsLegendary((await readRun())!.offer)).toBe(false);
});

it("ends at five wins and pays the prize exactly once", async () => {
  for (let win = 0; win < roguelikeRules.winsToFinish; win++) {
    await play({ won: true, stake: MatchStake.FULL.value });
  }
  expect(await readRun()).toMatchObject({ status: "finished", wins: 5, offer: [] });
  expect(await career.roguelike.prepareSeat({ accountId: tamerId })).toBeUndefined();
  const before = (await career.getState(tamerId)).profile!;
  const prize = await career.roguelike.claim({ accountId: tamerId });
  const after = (await career.getState(tamerId)).profile!;
  const { winsToFinish: wins } = roguelikeRules;
  const top = getRoguelikePrize({
    run: { wins, fullGames: wins },
    victories: listCareerUnlocks({ victories: [], arenaWins: wins }),
  });
  expect(prize).toMatchObject({ bits: top.bits, data: top.data });
  expect(Object.values(prize.packs).reduce((sum, count) => sum + count, 0)).toBe(top.packs);
  expect(after.bits - before.bits).toBe(top.bits);
  expect(after.data - before.data).toBe(top.data);
  expect(after.roguelike).toBeNull();
  await expect(career.roguelike.claim({ accountId: tamerId })).rejects.toMatchObject(invalid);
});

it("ends at zero hearts and refuses a claim while the run is alive", async () => {
  await prepare();
  await expect(career.roguelike.claim({ accountId: tamerId })).rejects.toMatchObject(invalid);
  for (let loss = 0; loss < roguelikeRules.hearts; loss++) {
    await play({ won: false });
  }
  expect(await readRun()).toMatchObject({ status: "finished", hearts: 0, perks: [] });
  const prize = await career.roguelike.claim({ accountId: tamerId });
  expect(prize.bits).toBeGreaterThan(0);
  expect(Object.keys(prize.packs)).toHaveLength(1);
});

it("pays a third of the prize and no booster to a player who stops after one lost match", async () => {
  await play({ won: false });
  await play({ won: false, turnCount: careerEconomy.lossMinimumTurns - 1 });
  await career.roguelike.retire({ accountId: tamerId });
  const whole = getRoguelikePrize({ run: { wins: 0, fullGames: roguelikeRules.hearts }, victories: [] });
  expect(await career.roguelike.claim({ accountId: tamerId })).toEqual({
    bits: Math.floor(whole.bits / roguelikeRules.hearts),
    data: Math.floor(whole.data / roguelikeRules.hearts),
    packs: {},
  });
});

it("counts a match once and lets a bot match pay less but count the same", async () => {
  const bits = async () => (await career.getState(tamerId)).profile!.bits;
  await prepare();
  const start = await bits();
  await play({ won: true, matchId: "same", againstBot: true });
  await prepare();
  await play({ won: true, matchId: "same", againstBot: true });
  expect(await readRun()).toMatchObject({ wins: 1, fullGames: 1, lastMatch: { bits: roguelikePrizes.botWinBits } });
  expect((await bits()) - start).toBe(roguelikePrizes.botWinBits);
  await play({ won: false, againstBot: true });
  expect((await bits()) - start).toBe(roguelikePrizes.botWinBits + roguelikePrizes.botLossBits);
  await play({ won: false });
  expect((await readRun())!.lastMatch!.bits).toBeGreaterThanOrEqual(roguelikePrizes.lossBits);
});

it("opens the next region's boosters and missions after two wins that count, against people or bots", async () => {
  const getProfile = async () => (await career.getState(tamerId)).profile!;
  const buy = () => career.buyPacks({ accountId: tamerId, productId: "BT6", amount: 1 });
  await play({ won: true, againstBot: true });
  await play({ won: true, stake: MatchStake.NONE.value });
  await play({ won: false, againstBot: true });
  expect(await getProfile()).toMatchObject({ victories: [], arenaWins: 1 });
  await expect(buy()).rejects.toThrow("locked");
  await play({ won: true });
  expect(await getProfile()).toMatchObject({ victories: [], arenaWins: 2 });
  await buy();
  const before = await getProfile();
  expect(before.collection.packs).toMatchObject({ BT6: 1 });
  expect(before.missions.every(({ progress }) => progress === 0)).toBe(true);
  const { unlocks } = await prepare();
  expect(unlocks).toEqual(listCareerUnlocks({ victories: [], arenaWins: 2 }));
  await play({ won: true });
  expect((await getProfile()).missions.find(({ mission }) => mission === "first-win")).toMatchObject({ paid: true });
});

it("only counts three games a day against the same person", async () => {
  expect(await career.roguelike.getStake([tamerId, rivalId])).toBe("full");
  for (let game = 0; game < careerEconomy.paidMatchesPerPair; game++) {
    await play({ won: game % 2 === 0 });
  }
  const stake = await career.roguelike.getStake([rivalId, tamerId]);
  expect(stake).toBe("none");
  await prepare();
  const { wins, hearts, perks } = (await readRun())!;
  await play({ won: false, stake });
  const lastMatch = { won: false, stake: "none", bits: 0, lostPerk: null };
  expect(await readRun()).toMatchObject({ wins, hearts, perks, offer: [], lastMatch });
  clock += 24 * 60 * 60 * 1000;
  expect(await career.roguelike.getStake([tamerId, rivalId])).toBe("full");
});

it("pays the winner but not the player who gives up in the first turns", async () => {
  await prepare();
  await play({ won: true, turnCount: careerEconomy.lossMinimumTurns - 1 });
  expect(await readRun()).toMatchObject({ wins: 1, fullGames: 1 });
  expect((await readRun())!.lastMatch!.bits).toBeGreaterThanOrEqual(roguelikePrizes.winBits);
  expect(await readRun(rivalId)).toMatchObject({
    hearts: roguelikeRules.hearts - 1,
    fullGames: 0,
    lastMatch: { won: false, bits: 0 },
  });
});

it("ignores a result that belongs to an earlier run", async () => {
  const { runId } = await prepare();
  await career.roguelike.retire({ accountId: tamerId });
  await career.roguelike.claim({ accountId: tamerId });
  await prepare();
  await career.roguelike.recordMatch({
    matchId: "late",
    players: [{ accountId: tamerId, runId }],
    winnerAccountId: tamerId,
    isDraw: false,
    stake: MatchStake.BOT.value,
    turnCount: 9,
    winnerSecurityCount: 1,
  });
  expect(await readRun()).toMatchObject({ wins: 0, fullGames: 0 });
});

it("changes nothing after a draw", async () => {
  const { runId, perks } = await prepare();
  await career.roguelike.recordMatch({
    matchId: "draw",
    players: [{ accountId: tamerId, runId }],
    winnerAccountId: null,
    isDraw: true,
    stake: MatchStake.BOT.value,
    turnCount: 9,
    winnerSecurityCount: 0,
  });
  expect(await readRun()).toMatchObject({ wins: 0, hearts: roguelikeRules.hearts, perks, offer: [] });
});

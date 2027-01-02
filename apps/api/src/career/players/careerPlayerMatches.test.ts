import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerStore } from "#api/career/CareerStore";
import { careerRecords } from "#api/career/careerRecords";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { CareerFriendStore } from "#api/career/players/CareerFriendStore";
import { countCareerPlayerWins } from "#api/career/players/countCareerPlayerWins";
import { lockCareerPlayers } from "#api/career/players/lockCareerPlayers";
import { payCareerMatch } from "#api/career/players/payCareerMatch";
import { readLastCareerMatch } from "#api/career/players/readLastCareerMatch";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { runRankedTransaction } from "#api/ranked/runRankedTransaction";

type MatchParams = { matchId: string; winnerAccountId?: string | null; turnCount?: number };

const fullGame = careerEconomy.lossMinimumTurns;
const dayMs = 24 * 60 * 60 * 1000;

let accounts: AccountStore;
let career: CareerStore;
let clock: number;
let tamerId: string;
let rivalId: string;

beforeEach(async () => {
  clock = Date.UTC(2026, 11, 21, 0, 1);
  accounts = new AccountStore(createMemoryPool());
  career = new CareerStore(accounts, { now });
  tamerId = (await accounts.accountForIdentity("discord", "tamer", "Tamer")).id;
  rivalId = (await accounts.accountForIdentity("discord", "rival", "Rival")).id;
  for (const accountId of [tamerId, rivalId]) {
    await career.start({ accountId, starter: CareerStarter.AGUMON.value });
  }
});

afterEach(() => accounts.close());

function now(): number {
  return (clock += 1000);
}

async function readPlayer(accountId: string) {
  const db = accounts.pool;
  const profile = await careerRecords.readProfile({ db, accountId });
  const { packs } = await careerRecords.readCollection({ db, accountId });
  return { bits: profile!.bits, data: profile!.data, packs };
}

function readLastMatch(accountId: string) {
  return readLastCareerMatch({ db: accounts.pool, accountId });
}

describe("a prize with Data and boosters", () => {
  const prize = { winBits: 700, winData: 900, winPacks: 1, lossBits: 80 };

  beforeEach(async () => {
    for (const accountId of [tamerId, rivalId]) {
      await completeCareerJourney({ accounts, accountId });
    }
  });

  function play({ matchId, winnerAccountId = tamerId, turnCount = fullGame }: MatchParams): Promise<void> {
    return runRankedTransaction({
      accounts,
      serialize: false,
      work: async (db) => {
        const players = await lockCareerPlayers({ db, accountIds: [tamerId, rivalId] });
        await payCareerMatch({
          db,
          players: players!,
          kind: CareerMatchKind.FRIEND.value,
          prize,
          matchId,
          winnerAccountId,
          turnCount,
          winnerSecurityCount: 0,
          now: now(),
          random: () => 0.99,
        });
      },
    });
  }

  it("pays the winner Bits, Data, the finished mission and one booster", async () => {
    const before = await readPlayer(tamerId);
    const productId = getCareerPrizeProducts({ victories: careerRivalIds }).at(-1)!;
    await play({ matchId: "one" });
    expect(await readPlayer(tamerId)).toEqual({
      bits: prize.winBits + careerEconomy.easyMissionBits,
      data: prize.winData,
      packs: { ...before.packs, [productId]: (before.packs[productId] ?? 0) + 1 },
    });
    expect(await readLastMatch(tamerId)).toMatchObject({
      matchId: "one",
      outcome: "win",
      opponentName: "Rival",
      bits: prize.winBits + careerEconomy.easyMissionBits,
      missionBits: careerEconomy.easyMissionBits,
      data: prize.winData,
      packs: { [productId]: 1 },
      isPaid: true,
    });
  });

  it("pays a loss without Data or a booster", async () => {
    const { packs } = await readPlayer(rivalId);
    await play({ matchId: "one" });
    expect(await readPlayer(rivalId)).toEqual({ bits: prize.lossBits, data: 0, packs });
    expect(await readLastMatch(rivalId)).toMatchObject({ outcome: "loss", packs: {}, isPaid: true });
  });

  it("pays both players of a full draw the loss amount", async () => {
    await play({ matchId: "one", winnerAccountId: null });
    for (const accountId of [tamerId, rivalId]) {
      expect((await readPlayer(accountId)).bits).toBe(prize.lossBits);
      expect(await readLastMatch(accountId)).toMatchObject({ outcome: "draw", isPaid: true });
    }
  });

  it("pays nothing for a short loss and still pays its winner", async () => {
    await play({ matchId: "one", turnCount: fullGame - 1 });
    expect((await readPlayer(rivalId)).bits).toBe(0);
    expect(await readLastMatch(rivalId)).toMatchObject({ bits: 0, packs: {}, isPaid: false });
    expect((await readPlayer(tamerId)).data).toBe(prize.winData);
  });

  it("pays the same match once", async () => {
    await play({ matchId: "one" });
    const paid = await readPlayer(tamerId);
    await play({ matchId: "one" });
    expect(await readPlayer(tamerId)).toEqual(paid);
    expect(await countCareerPlayerWins({ db: accounts.pool, accountId: tamerId })).toBe(1);
  });

  it("pays nobody for the fourth match of a pair in 24 hours and pays again the next day", async () => {
    for (const matchId of ["one", "two", "three"]) {
      await play({ matchId });
    }
    const paid = [await readPlayer(tamerId), await readPlayer(rivalId)];
    await play({ matchId: "four" });
    expect([await readPlayer(tamerId), await readPlayer(rivalId)]).toEqual(paid);
    expect(await readLastMatch(tamerId)).toMatchObject({ matchId: "four", outcome: "win", isPaid: false, bits: 0 });
    expect(await countCareerPlayerWins({ db: accounts.pool, accountId: tamerId })).toBe(3);
    clock += dayMs;
    await play({ matchId: "five" });
    expect((await readPlayer(tamerId)).bits).toBe(paid[0]!.bits + prize.winBits);
  });
});

describe("friend matches", () => {
  let friends: CareerFriendStore;

  beforeEach(() => {
    friends = new CareerFriendStore(accounts, { now });
  });

  function play({ matchId, winnerAccountId = tamerId, turnCount = fullGame }: MatchParams): Promise<void> {
    return friends.recordMatch({
      matchId,
      accountIds: [tamerId, rivalId],
      winnerAccountId,
      turnCount,
      winnerSecurityCount: 0,
    });
  }

  it("pays both players without boosters or Data", async () => {
    const { packs } = await readPlayer(tamerId);
    await play({ matchId: "one" });
    await play({ matchId: "one" });
    expect(await readPlayer(tamerId)).toEqual({ bits: careerEconomy.friendWinBits, data: 0, packs });
    expect(await readPlayer(rivalId)).toEqual({ bits: careerEconomy.friendLossBits, data: 0, packs });
    expect(await readLastMatch(tamerId)).toEqual({
      matchId: "one",
      kind: "friend",
      outcome: "win",
      opponentName: "Rival",
      bits: careerEconomy.friendWinBits,
      data: 0,
      packs: {},
      isPaid: true,
      turnCount: fullGame,
      securityCount: 0,
    });
  });

  it("counts short matches against the pair limit whoever won them", async () => {
    await play({ matchId: "one", turnCount: 1 });
    await play({ matchId: "two", turnCount: 1, winnerAccountId: rivalId });
    await play({ matchId: "three", turnCount: 1 });
    await play({ matchId: "four", winnerAccountId: rivalId });
    expect((await readPlayer(tamerId)).bits).toBe(careerEconomy.friendWinBits * 2);
    expect((await readPlayer(rivalId)).bits).toBe(careerEconomy.friendWinBits);
    expect(await readLastMatch(rivalId)).toMatchObject({ matchId: "four", outcome: "win", isPaid: false });
  });

  it("records nothing when one player holds both seats or never started Career", async () => {
    const guestId = (await accounts.accountForIdentity("discord", "guest", "Guest")).id;
    for (const opponentId of [tamerId, guestId]) {
      await friends.recordMatch({
        matchId: opponentId,
        accountIds: [tamerId, opponentId],
        winnerAccountId: tamerId,
        turnCount: fullGame,
        winnerSecurityCount: 0,
      });
    }
    expect(await readLastMatch(tamerId)).toBeNull();
    expect((await readPlayer(tamerId)).bits).toBe(0);
  });

  it("accepts only a legal deck the player owns", async () => {
    const db = accounts.pool;
    const collection = await careerRecords.readCollection({ db, accountId: tamerId });
    const [deck] = collection.decks;
    expect(await friends.prepareDeck({ accountId: tamerId, deckId: deck!.id })).toMatchObject(deck!);
    expect(await friends.prepareDeck({ accountId: rivalId, deckId: deck!.id })).toBeUndefined();
    expect(await friends.prepareDeck({ accountId: tamerId, deckId: undefined })).toBeUndefined();
    await careerRecords.saveCollection({ db, accountId: tamerId, collection: { ...collection, cards: {} } });
    expect(await friends.prepareDeck({ accountId: tamerId, deckId: deck!.id })).toBeUndefined();
  });
});

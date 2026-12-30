import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { AccountStore } from "#api/accounts/AccountStore";
import { CareerLeagueStore } from "#api/career/CareerLeagueStore";
import { CareerStore } from "#api/career/CareerStore";
import { careerRecords } from "#api/career/careerRecords";
import { completeCareerJourney } from "#api/career/completeCareerJourney.fixture";
import { getCareerScopeKey } from "#api/career/getCareerScopeKey";
import { CareerFriendStore } from "#api/career/players/CareerFriendStore";
import { countCareerPlayerWins } from "#api/career/players/countCareerPlayerWins";
import { readLastCareerMatch } from "#api/career/players/readLastCareerMatch";
import { createMemoryPool } from "#api/db/memoryPool.fixture";

type MatchParams = { matchId: string; winnerAccountId?: string | null; turnCount?: number };

const fullGame = careerEconomy.lossMinimumTurns;
const dayMs = 24 * 60 * 60 * 1000;

let accounts: AccountStore;
let career: CareerStore;
let clock: number;
let tamerId: string;
let rivalId: string;

beforeEach(async () => {
  clock = careerLeagueCalendar.startsAt + 60_000;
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
  const { packs } = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
  return { bits: profile!.bits, packs };
}

function readLastMatch(accountId: string) {
  return readLastCareerMatch({ db: accounts.pool, accountId });
}

describe("ranked rewards", () => {
  let league: CareerLeagueStore;

  beforeEach(async () => {
    league = new CareerLeagueStore(accounts, now, () => 0.99);
    for (const accountId of [tamerId, rivalId]) {
      await completeCareerJourney({ accounts, accountId });
      await league.join({ accountId, season: league.getSeason(), starter: CareerStarter.GABUMON.value });
    }
  });

  function play({ matchId, winnerAccountId = tamerId, turnCount = fullGame }: MatchParams): Promise<void> {
    return league.recordMatch({
      matchId,
      season: league.getSeason(),
      format: CareerLeagueBand.STANDARD.value,
      accountIds: [tamerId, rivalId],
      winnerAccountId,
      turnCount,
    });
  }

  function readSeasonCollection(accountId: string) {
    const scope = getCareerScopeKey({ scope: CareerScope.LEAGUE.value, season: league.getSeason() });
    return careerRecords.readCollection({ db: accounts.pool, accountId, scope });
  }

  it("pays the winner Bits and one Journey booster and leaves the season collection alone", async () => {
    const before = await readPlayer(tamerId);
    const season = await readSeasonCollection(tamerId);
    const productId = getCareerPrizeProducts({ victories: careerRivalIds }).at(-1)!;
    await play({ matchId: "one" });
    expect(await readPlayer(tamerId)).toEqual({
      bits: careerEconomy.leagueWinBits,
      packs: { ...before.packs, [productId]: (before.packs[productId] ?? 0) + 1 },
    });
    expect(await readSeasonCollection(tamerId)).toEqual(season);
    expect(await readLastMatch(tamerId)).toEqual({
      matchId: "one",
      kind: "ranked",
      outcome: "win",
      opponentName: "Rival",
      bits: careerEconomy.leagueWinBits,
      packs: { [productId]: 1 },
      ratingChange: 16,
      isPaid: true,
    });
  });

  it("pays a loss without a booster", async () => {
    const { packs } = await readPlayer(rivalId);
    await play({ matchId: "one" });
    expect(await readPlayer(rivalId)).toEqual({ bits: careerEconomy.leagueLossBits, packs });
    expect(await readLastMatch(rivalId)).toMatchObject({
      outcome: "loss",
      opponentName: "Tamer",
      packs: {},
      ratingChange: -16,
      isPaid: true,
    });
  });

  it("pays both players of a full draw the loss amount", async () => {
    await play({ matchId: "one", winnerAccountId: null });
    for (const accountId of [tamerId, rivalId]) {
      expect((await readPlayer(accountId)).bits).toBe(careerEconomy.leagueLossBits);
      expect(await readLastMatch(accountId)).toMatchObject({ outcome: "draw", ratingChange: 0, isPaid: true });
    }
  });

  it("pays nothing for a short loss and still pays its winner", async () => {
    await play({ matchId: "one", turnCount: fullGame - 1 });
    expect((await readPlayer(rivalId)).bits).toBe(0);
    expect(await readLastMatch(rivalId)).toMatchObject({ bits: 0, packs: {}, ratingChange: -16, isPaid: false });
    expect((await readPlayer(tamerId)).bits).toBe(careerEconomy.leagueWinBits);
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
    expect((await readPlayer(tamerId)).bits).toBe(paid[0]!.bits + careerEconomy.leagueWinBits);
  });

  it("does not let friend matches use up the Ranked limit", async () => {
    const friends = new CareerFriendStore(accounts, { now });
    for (const matchId of ["one", "two", "three"]) {
      await friends.recordMatch({
        matchId,
        accountIds: [tamerId, rivalId],
        winnerAccountId: tamerId,
        turnCount: fullGame,
      });
    }
    await play({ matchId: "ranked" });
    expect(await readLastMatch(tamerId)).toMatchObject({ matchId: "ranked", kind: "ranked", isPaid: true });
  });

  it("pays nobody who has not joined the season", async () => {
    const guestId = (await accounts.accountForIdentity("discord", "guest", "Guest")).id;
    await career.start({ accountId: guestId, starter: CareerStarter.AGUMON.value });
    await league.recordMatch({
      matchId: "one",
      season: league.getSeason(),
      format: CareerLeagueBand.STANDARD.value,
      accountIds: [tamerId, guestId],
      winnerAccountId: tamerId,
      turnCount: fullGame,
    });
    expect((await readPlayer(tamerId)).bits).toBe(0);
    expect(await readLastMatch(tamerId)).toBeNull();
  });
});

describe("friend matches", () => {
  let friends: CareerFriendStore;

  beforeEach(() => {
    friends = new CareerFriendStore(accounts, { now });
  });

  function play({ matchId, winnerAccountId = tamerId, turnCount = fullGame }: MatchParams): Promise<void> {
    return friends.recordMatch({ matchId, accountIds: [tamerId, rivalId], winnerAccountId, turnCount });
  }

  it("pays both players without boosters or rating", async () => {
    const { packs } = await readPlayer(tamerId);
    await play({ matchId: "one" });
    await play({ matchId: "one" });
    expect(await readPlayer(tamerId)).toEqual({ bits: careerEconomy.friendWinBits, packs });
    expect(await readPlayer(rivalId)).toEqual({ bits: careerEconomy.friendLossBits, packs });
    expect(await readLastMatch(tamerId)).toEqual({
      matchId: "one",
      kind: "friend",
      outcome: "win",
      opponentName: "Rival",
      bits: careerEconomy.friendWinBits,
      packs: {},
      ratingChange: 0,
      isPaid: true,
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
      });
    }
    expect(await readLastMatch(tamerId)).toBeNull();
    expect((await readPlayer(tamerId)).bits).toBe(0);
  });

  it("accepts only a legal deck the player owns", async () => {
    const db = accounts.pool;
    const scope = CareerScope.JOURNEY.value;
    const collection = await careerRecords.readCollection({ db, accountId: tamerId, scope });
    const [deck] = collection.decks;
    expect(await friends.prepareDeck({ accountId: tamerId, deckId: deck!.id })).toMatchObject(deck!);
    expect(await friends.prepareDeck({ accountId: rivalId, deckId: deck!.id })).toBeUndefined();
    expect(await friends.prepareDeck({ accountId: tamerId, deckId: undefined })).toBeUndefined();
    await careerRecords.saveCollection({ db, accountId: tamerId, scope, collection: { ...collection, cards: {} } });
    expect(await friends.prepareDeck({ accountId: tamerId, deckId: deck!.id })).toBeUndefined();
  });
});

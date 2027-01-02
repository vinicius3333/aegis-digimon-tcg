import type { CustomBuildPayload } from "@aegis/shared/customCards/CustomBuildContracts";
import { CustomCardsError } from "@aegis/shared/customCards/CustomCardsError";
import type { CustomDecksResponse } from "@aegis/shared/customCards/CustomDeckContracts";
import type {
  CustomSetCard,
  OwnCustomSet,
  SortCustomCardsResponse,
} from "@aegis/shared/customCards/CustomSetContracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCardBody, customCardFacts } from "#api/customCards/createCardBody.fixture";
import {
  startCustomCardsServer,
  type CustomCardsServer,
  type CustomCardsUser,
} from "#api/customCards/startCustomCardsServer.fixture";

let server: CustomCardsServer;
let author: CustomCardsUser;
let setId: string;

beforeEach(async () => {
  vi.stubEnv("AEGIS_CUSTOM_CARDS", "everyone");
  server = await startCustomCardsServer();
  author = await server.createUser("Author");
  ({ setId } = await server.createSet({ user: author }));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await server.close();
});

type MoveParams = { from: CustomSetCard; to: number };

function getMoveRequest({ from, to }: MoveParams) {
  return {
    method: "PUT",
    path: `/account/custom-sets/${setId}/cards/${to}`,
    user: author,
    body: {
      ...createCardBody({ faceImageHash: from.faceImageHash }),
      previousCardNumber: from.cardNumber,
      expectedUpdatedAt: from.updatedAt,
    },
  };
}

function readSet(): Promise<OwnCustomSet> {
  return server.read({ method: "GET", path: `/account/custom-sets/${setId}`, user: author });
}

async function readPublishedNumbers(build: number): Promise<number[]> {
  const path = `/community/custom-sets/${setId}/builds/${build}`;
  const { cards } = await server.read<CustomBuildPayload>({ method: "GET", path, user: author });
  return cards.map(({ definition }) => definition.custom.cardNumber);
}

it("moves a card to a new number and updates the decks of its author", async () => {
  const card = await server.addCard({ user: author, setId });
  await server.addCard({ user: author, setId, cardNumber: 2 });
  const contents = { name: "Tide rush", mainDeck: ["#001", "#002", "#001"], eggDeck: [] };
  await server.read({
    method: "PUT",
    path: `/account/custom-sets/${setId}/showcase-decks/showcase`,
    user: author,
    body: contents,
  });
  await server.read({
    method: "PUT",
    path: "/account/custom-decks/saved",
    user: author,
    body: { ...contents, setId },
  });
  const moved = await server.read<CustomSetCard>(getMoveRequest({ from: card, to: 77 }));
  expect(moved).toMatchObject({ cardNumber: 77, facts: { name: "Tidemon" } });
  const set = await readSet();
  expect(set.cards.map(({ cardNumber }) => cardNumber)).toEqual([2, 77]);
  expect(set.retiredCardNumbers ?? []).toEqual([]);
  expect(set.showcaseDecks[0]?.mainDeck).toEqual(["#077", "#002", "#077"]);
  const { decks } = await server.read<CustomDecksResponse>({
    method: "GET",
    path: "/account/custom-decks",
    user: author,
  });
  expect(decks[0]?.mainDeck).toEqual(["#077", "#002", "#077"]);
});

it("refuses a number that is taken or changed in another tab", async () => {
  const card = await server.addCard({ user: author, setId });
  await server.addCard({ user: author, setId, cardNumber: 2 });
  const taken = { status: 409, error: CustomCardsError.CARD_NUMBER_TAKEN.value };
  expect(await server.getFailure(getMoveRequest({ from: card, to: 2 }))).toEqual(taken);
  const stale = { ...card, updatedAt: card.updatedAt - 1 };
  const changed = { status: 409, error: CustomCardsError.CARD_CHANGED.value };
  expect(await server.getFailure(getMoveRequest({ from: stale, to: 3 }))).toEqual(changed);
  expect(await server.getFailure(getMoveRequest({ from: { ...card, cardNumber: 9 }, to: 3 }))).toEqual(changed);
  expect((await readSet()).cards.map(({ cardNumber }) => cardNumber)).toEqual([1, 2]);
});

it("gives the number of a deleted card to a card whose author chooses it", async () => {
  const card = await server.addCard({ user: author, setId });
  for (const cardNumber of [2, 3]) {
    const { updatedAt } = await server.addCard({ user: author, setId, cardNumber });
    await server.call({
      method: "DELETE",
      path: `/account/custom-sets/${setId}/cards/${cardNumber}`,
      user: author,
      body: { expectedUpdatedAt: updatedAt },
    });
  }
  const create = { method: "PUT", path: `/account/custom-sets/${setId}/cards/3`, user: author };
  expect(await server.getFailure({ ...create, body: createCardBody() })).toEqual({
    status: 409,
    error: CustomCardsError.CARD_CHANGED.value,
  });
  expect(await server.read(getMoveRequest({ from: card, to: 2 }))).toMatchObject({ cardNumber: 2 });
  await server.read({ ...create, body: { ...createCardBody(), expectedUpdatedAt: null } });
  const set = await readSet();
  expect(set.cards.map(({ cardNumber }) => cardNumber)).toEqual([2, 3]);
  expect(set.retiredCardNumbers ?? []).toEqual([]);
});

it("moves a published card and leaves its published version and its old number alone", async () => {
  const published = await server.addCard({ user: author, setId });
  await server.publish({ user: author, setId });
  const added = await server.addCard({ user: author, setId, cardNumber: 2 });
  expect(await server.read(getMoveRequest({ from: published, to: 5 }))).toMatchObject({ cardNumber: 5 });
  expect(await server.read(getMoveRequest({ from: added, to: 6 }))).toMatchObject({ cardNumber: 6 });
  const set = await readSet();
  expect(set.cards.map(({ cardNumber }) => cardNumber)).toEqual([5, 6]);
  expect(set.retiredCardNumbers).toEqual([1]);
  expect(await readPublishedNumbers(1)).toEqual([1]);
  await server.publish({ user: author, setId });
  expect(await readPublishedNumbers(1)).toEqual([1]);
  expect(await readPublishedNumbers(2)).toEqual([5, 6]);
});

describe("saved decks of a published set", () => {
  const library = () => `/account/custom-sets/library/${setId}`;
  let player: CustomCardsUser;
  let cards: CustomSetCard[];

  beforeEach(async () => {
    cards = [
      await server.addCard({ user: author, setId }),
      await server.addCard({ user: author, setId, cardNumber: 2 }),
    ];
    await server.publish({ user: author, setId });
    player = await server.createUser("Player");
  });

  async function saveDeck(mainDeck: string[], build?: number): Promise<void> {
    const body = { setId, name: "Tide rush", mainDeck, eggDeck: [], build };
    await server.read({ method: "PUT", path: "/account/custom-decks/saved", user: player, body });
  }

  async function readDeck(build?: number): Promise<string[] | undefined> {
    const query = build === undefined ? "" : `?setId=${setId}&build=${build}`;
    const path = `/account/custom-decks${query}`;
    const { decks } = await server.read<CustomDecksResponse>({ method: "GET", path, user: player });
    return decks[0]?.mainDeck;
  }

  async function swapCards(): Promise<void> {
    const parked = await server.read<CustomSetCard>(getMoveRequest({ from: cards[0]!, to: 3 }));
    await server.read(getMoveRequest({ from: cards[1]!, to: 1 }));
    await server.read(getMoveRequest({ from: parked, to: 2 }));
  }

  it("follow a card to its new number when the author publishes", async () => {
    await saveDeck(["#001", "#002", "BT1-010"]);
    await server.read(getMoveRequest({ from: cards[0]!, to: 5 }));
    expect(await readDeck()).toEqual(["#001", "#002", "BT1-010"]);
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#005", "#002", "BT1-010"]);
  });

  it("stay on the version in the library until the player updates it", async () => {
    await server.read({ method: "PUT", path: library(), user: player });
    await saveDeck(["#001", "#002"]);
    await swapCards();
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#001", "#002"]);
    await server.read({ method: "PUT", path: library(), user: player });
    expect(await readDeck()).toEqual(["#002", "#001"]);
  });

  it("use the numbers of the version that a room plays", async () => {
    await swapCards();
    await server.publish({ user: author, setId });
    await saveDeck(["#001", "#001", "#002"]);
    expect(await readDeck(1)).toEqual(["#002", "#002", "#001"]);
    await saveDeck(["#001"], 1);
    expect(await readDeck(1)).toEqual(["#001"]);
    expect(await readDeck()).toEqual(["#002"]);
  });

  it("follow a card through several versions", async () => {
    await saveDeck(["#001"]);
    let card = cards[0]!;
    for (const to of [5, 9]) {
      card = await server.read<CustomSetCard>(getMoveRequest({ from: card, to }));
      await server.publish({ user: author, setId });
    }
    expect(await readDeck()).toEqual(["#009"]);
    expect(await readDeck(2)).toEqual(["#005"]);
    expect(await readDeck(1)).toEqual(["#001"]);
  });

  it("do not take a new card that uses the old number", async () => {
    await saveDeck(["#001"]);
    await server.read(getMoveRequest({ from: cards[0]!, to: 5 }));
    const create = {
      method: "PUT",
      path: `/account/custom-sets/${setId}/cards/1`,
      user: author,
      body: { ...createCardBody({ faceImageHash: cards[0]!.faceImageHash }), expectedUpdatedAt: null },
    };
    const added = await server.read<CustomSetCard>(create);
    await server.read(getMoveRequest({ from: added, to: 7 }));
    await server.read(create);
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#005"]);
    await saveDeck(["#001", "#005", "#007"]);
    expect(await readDeck(1)).toEqual(["#001", "#007"]);
  });

  it("do not take a new card that gets the number of a deleted card", async () => {
    await saveDeck(["#001", "#002"]);
    await server.call({
      method: "DELETE",
      path: `/account/custom-sets/${setId}/cards/1`,
      user: author,
      body: { expectedUpdatedAt: cards[0]!.updatedAt },
    });
    const added = await server.addCard({ user: author, setId, cardNumber: 3 });
    await server.read(getMoveRequest({ from: added, to: 1 }));
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#002"]);
  });

  it("keep the number of a card that moves back before the author publishes", async () => {
    await saveDeck(["#001"]);
    const moved = await server.read<CustomSetCard>(getMoveRequest({ from: cards[0]!, to: 5 }));
    await server.read(getMoveRequest({ from: moved, to: 1 }));
    await server.addCard({ user: author, setId, cardNumber: 3 });
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#001"]);
  });

  it("keep the cards that the author chose on the published version while the draft uses other numbers", async () => {
    player = author;
    await saveDeck(["#001", "#001", "#002"]);
    await swapCards();
    expect(await readDeck(1)).toEqual(["#001", "#001", "#002"]);
    await saveDeck(["#001", "#002", "#002"], 1);
    const preview = { method: "POST", path: `/account/custom-sets/${setId}/builds`, user: author };
    await server.read({ ...preview, body: { kind: "preview", notes: "" } });
    expect(await readDeck(2)).toEqual(["#002", "#001", "#001"]);
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#002", "#001", "#001"]);
    expect(await readDeck(1)).toEqual(["#001", "#002", "#002"]);
  });

  it("keep the cards that the author chose on a preview", async () => {
    player = author;
    await swapCards();
    const preview = { method: "POST", path: `/account/custom-sets/${setId}/builds`, user: author };
    await server.read({ ...preview, body: { kind: "preview", notes: "" } });
    await saveDeck(["#001"], 2);
    expect(await readDeck(2)).toEqual(["#001"]);
    expect(await readDeck(1)).toEqual(["#002"]);
    const first = (await readSet()).cards[0]!;
    await server.read(getMoveRequest({ from: first, to: 8 }));
    expect(await readDeck(1)).toEqual(["#002"]);
    await server.publish({ user: author, setId });
    expect(await readDeck()).toEqual(["#008"]);
  });

  it.each(["?setId=ZZZ&build=1", "?build=1", "?setId=K7M4Q2XP", "?setId=K7M4Q2XP&build=0"])(
    "refuse a version that is not valid: %s",
    async (query) => {
      const path = `/account/custom-decks${query}`;
      expect((await server.call({ method: "GET", path, user: player })).status).toBeGreaterThanOrEqual(400);
    },
  );
});

it("swaps the numbers of two published cards", async () => {
  const first = await server.addCard({ user: author, setId });
  const second = await server.addCard({ user: author, setId, cardNumber: 2 });
  await server.publish({ user: author, setId });
  const parked = await server.read<CustomSetCard>(getMoveRequest({ from: first, to: 3 }));
  await server.read(getMoveRequest({ from: second, to: 1 }));
  await server.read(getMoveRequest({ from: parked, to: 2 }));
  const set = await readSet();
  expect(set.cards.map(({ cardNumber }) => cardNumber)).toEqual([1, 2]);
  expect(set.retiredCardNumbers ?? []).toEqual([]);
});

describe("sorting the cards of a set", () => {
  const addCard = (cardNumber: number, facts: object) =>
    server.addCard({ user: author, setId, cardNumber, facts: { ...customCardFacts, ...facts } });

  function getSortRequest(expectedUpdatedAt: number) {
    const path = `/account/custom-sets/${setId}/card-order`;
    return { method: "POST", path, user: author, body: { expectedUpdatedAt } };
  }

  async function readDeck(user: CustomCardsUser): Promise<string[] | undefined> {
    const { decks } = await server.read<CustomDecksResponse>({ method: "GET", path: "/account/custom-decks", user });
    return decks[0]?.mainDeck;
  }

  it("gives new numbers in order while every deck keeps its cards", async () => {
    const unmoved = await addCard(1, { name: "Red Option", colors: ["Red"] });
    await addCard(2, { name: "Blue Option B" });
    await addCard(5, { name: "Blue Option A" });
    await server.publish({ user: author, setId });
    const player = await server.createUser("Player");
    const mainDeck = ["#001", "#005", "#002"];
    const body = { setId, name: "Tide rush", mainDeck, eggDeck: [] };
    await server.read({ method: "PUT", path: "/account/custom-decks/author", user: author, body });
    await server.read({ method: "PUT", path: "/account/custom-decks/player", user: player, body });

    const { set, moves } = await server.read<SortCustomCardsResponse>(getSortRequest((await readSet()).updatedAt));
    expect(set.cards.map(({ cardNumber, facts }) => [cardNumber, facts.name])).toEqual([
      [1, "Red Option"],
      [2, "Blue Option A"],
      [3, "Blue Option B"],
    ]);
    expect(moves).toEqual([
      { from: 5, to: 2 },
      { from: 2, to: 3 },
    ]);
    expect(set.cards.map(({ faceImageHash }) => faceImageHash)).toEqual([unmoved.faceImageHash, null, null]);
    expect(set.retiredCardNumbers).toEqual([5]);
    expect(await readDeck(player)).toEqual(mainDeck);

    for (const { cardNumber, facts, updatedAt } of set.cards) {
      const face = { faceImageHash: unmoved.faceImageHash };
      await server.read({
        method: "PUT",
        path: `/account/custom-sets/${setId}/cards/${cardNumber}`,
        user: author,
        body: { ...createCardBody({ ...face, facts }), expectedUpdatedAt: updatedAt },
      });
    }
    await server.publish({ user: author, setId });
    expect(await readDeck(author)).toEqual(["#001", "#002", "#003"]);
    expect(await readDeck(player)).toEqual(["#001", "#002", "#003"]);
    expect(await server.read(getSortRequest((await readSet()).updatedAt))).toMatchObject({ moves: [] });
  });

  it("refuses to sort a set that changed in another tab", async () => {
    await addCard(2, {});
    const { updatedAt } = await readSet();
    expect(await server.getFailure(getSortRequest(updatedAt - 1))).toEqual({
      status: 409,
      error: CustomCardsError.SET_CHANGED.value,
    });
    expect((await readSet()).cards.map(({ cardNumber }) => cardNumber)).toEqual([2]);
  });

  it("refuses to sort the set of another account", async () => {
    await addCard(2, {});
    const { updatedAt } = await readSet();
    const stranger = await server.createUser("Stranger");
    expect(await server.getFailure({ ...getSortRequest(updatedAt), user: stranger })).toEqual({
      status: 404,
      error: CustomCardsError.SET_NOT_FOUND.value,
    });
  });
});

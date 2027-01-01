import type { CustomDeck } from "@aegis/shared/customCards/CustomDeckContracts";
import { afterEach, expect, it, vi } from "vitest";
import { customCardsApi } from "@/customCards/api/customCardsApi";
import { loadLobbyDecks } from "@/customCards/play/loadLobbyDecks";
import { createCustomBuildPayload } from "@/customCards/testkit/createCustomBuildPayload";
import { stubCustomCardsFetch } from "@/customCards/testkit/stubCustomCardsFetch";

const setId = "K7M4Q2XP";

function createDeck(overrides: Partial<CustomDeck>): CustomDeck {
  return { setId, deckId: "tide", name: "Tide rush", mainDeck: [], eggDeck: [], updatedAt: 1, ...overrides };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("uses the card numbers of the version that the match plays", async () => {
  const build = 912;
  const cards = [{ cardNumber: 1 }, { cardNumber: 2 }];
  const payload = createCustomBuildPayload({ setId, build, cards });
  stubCustomCardsFetch({ [`/builds/${build}`]: payload, [`/custom-sets/${setId}`]: { latestBuild: { build } } });
  const listMyDecks = vi
    .spyOn(customCardsApi, "listMyDecks")
    .mockResolvedValue({ decks: [createDeck({ build, mainDeck: ["#002"] })] });
  const target = { kind: "play" } as const;
  const sets = [{ setId, isOwn: false }];
  const stale = { sets, decks: [createDeck({ build: 911, mainDeck: ["#001"] })] };
  const { decks } = await loadLobbyDecks({ library: stale, target, limit: 5 });
  expect(listMyDecks).toHaveBeenCalledExactlyOnceWith({ setId, build });
  expect(decks.map(({ deck }) => deck.mainDeck)).toEqual([[payload.cards[1]!.definition.cardId]]);
  const current = { sets, decks: [createDeck({ build, mainDeck: ["#001"] })] };
  await loadLobbyDecks({ library: current, target, limit: 5 });
  expect(listMyDecks).toHaveBeenCalledOnce();
});

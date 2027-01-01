import { CardKind } from "@aegis/shared/schema/enums";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const slot = { filter: { kind: ["Tamer"] }, count: 1, to: "hand" };

type LookParams = { isPrivate?: true; rest: "deckBottom" | "deckTop" | "trash" };

async function playLook({ isPrivate, rest }: LookParams) {
  const looks = { kind: "RevealAdd", revealCount: 3, add: [slot], rest, ...(isPrivate && { isPrivate }) };
  const match = setupCustomScriptMatch({
    cards: {
      source: { effects: [{ trigger: "OnPlay", actions: [looks] }] },
      tamer: { kind: CardKind.Tamer, dp: undefined, level: undefined },
      other: { name: "Quiet Pebble" },
    },
    board: ({ source, tamer, other }) => ({
      0: {
        hand: [{ card: source, as: "source" }],
        deck: [{ card: other, as: "first" }, { card: tamer, as: "tamer" }, other, { card: other, as: "fourth" }],
      },
    }),
  });
  await match.play("source");
  const { instanceId } = match.inst("tamer");
  return {
    match,
    player: match.state.players[0]!,
    shown: match.events.flatMap((event) => (event.kind === "cardRevealed" ? [event.cardId] : [])),
    named: match.events.some(
      (event) => event.kind === "cardsMoved" && event.instanceIds.includes(instanceId) && event.cardIds !== undefined,
    ),
  };
}

describe("looking at the top of the deck in private", () => {
  it.each([
    { rest: "deckBottom", trashed: 0, first: "fourth" },
    { rest: "deckTop", trashed: 0, first: "first" },
    { rest: "trash", trashed: 2, first: "fourth" },
  ] as const)("takes the chosen card and moves the rest to $rest", async ({ rest, trashed, first }) => {
    const { match, player } = await playLook({ isPrivate: true, rest });
    expect(player.hand.map(({ instanceId }) => instanceId)).toEqual([match.inst("tamer").instanceId]);
    expect(player.trash).toHaveLength(trashed);
    expect(player.deck[0]!.instanceId).toBe(match.inst(first).instanceId);
    expect(player.deck.every(({ faceUp }) => !faceUp)).toBe(true);
  });

  it("names the cards only in the choice of its player", async () => {
    const { match, shown, named } = await playLook({ isPrivate: true, rest: "trash" });
    expect({ shown, named }).toEqual({ shown: [], named: false });
    expect(match.decisions.map(({ seat, req }) => [seat, req.options?.visibleCards?.length])).toEqual([[0, 3]]);
  });

  it("differs from a reveal, which names the cards for both players", async () => {
    const { shown, named } = await playLook({ rest: "trash" });
    expect(shown).toHaveLength(3);
    expect(named).toBe(true);
  });
});

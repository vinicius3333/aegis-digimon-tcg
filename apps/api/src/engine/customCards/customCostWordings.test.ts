import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(request: SuggestCustomScriptRequest) {
  const { isComplete, script } = await suggestScript({ index, request });
  expect(isComplete).toBe(true);
  return { ...request, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

type CustomMatch = Pick<ReturnType<typeof setupCustomScriptMatch>, "engine" | "perm" | "ready" | "resolve">;

async function attack({ match, attacker }: { match: CustomMatch; attacker: string }): Promise<void> {
  await match.ready();
  const { permanentId: attackerPermanentId } = match.perm(attacker);
  expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } })).toEqual({
    ok: true,
  });
  await match.resolve();
}

const low = { name: "Low Reef", level: 3 };
const middle = { name: "Middle Reef", level: 4 };
const high = { name: "High Reef", level: 5 };
const harbor = { types: ["Harbor"], level: 3, dp: 3000 };

describe("costs that no official script pays the same way, in a real match", () => {
  it.each([
    { stacked: 3, paid: 2 },
    { stacked: 1, paid: 0 },
  ])("trashes the $paid bottom digivolution cards out of $stacked", async ({ stacked, paid }) => {
    const source = await readCard({
      effectText: "[When Attacking] By trashing the bottom 2 digivolution cards of this Digimon, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 15000 }, low, middle, high },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "attacker", under: [ids.low, ids.middle, ids.high].slice(0, stacked) }],
          deck: [ids.low, ids.low, ids.low],
        },
        1: { security: [ids.low, ids.low] },
      }),
    });
    const before = match.perm("attacker").stack.map(({ cardId }) => cardId);
    await attack({ match, attacker: "attacker" });
    const { hand, trash } = match.state.players[0]!;
    expect(hand).toHaveLength(paid > 0 ? 1 : 0);
    expect(match.perm("attacker").stack.map(({ cardId }) => cardId)).toEqual(before.slice(paid));
    expect(trash.map(({ cardId }) => cardId).sort()).toEqual(before.slice(0, paid).sort());
  });

  it.each([
    { preferOptionIndex: 0, stays: false },
    { preferOptionIndex: 1, stays: true },
  ])("pays only the chosen cost of two: $preferOptionIndex", async ({ preferOptionIndex, stays }) => {
    const source = await readCard({
      effectText:
        "[On Play] By deleting this Digimon or trashing 1 card in your hand, <Draw 2> and 1 of your opponent's Digimon gets -3000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      preferOptionIndex,
      cards: { source, low, rival: { dp: 9000 } },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids.low], deck: [ids.low, ids.low, ids.low, ids.low] },
        1: { battleArea: [{ card: ids.rival, as: "rival" }] },
      }),
    });
    await match.play("play");
    const { battleArea, hand, trash } = match.state.players[0]!;
    expect(battleArea).toHaveLength(stays ? 1 : 0);
    expect(trash.map(({ cardId }) => cardId)).toEqual([stays ? match.cardIds.low : match.cardIds.source]);
    expect(hand).toHaveLength(stays ? 2 : 3);
    expect(match.perm("rival").currentDP).toBe(6000);
  });

  it.each([
    { inTrash: 1, autoDeclineOptional: false, drawn: 1 },
    { inTrash: 0, autoDeclineOptional: false, drawn: 0 },
    { inTrash: 1, autoDeclineOptional: true, drawn: 0 },
  ])(
    "draws $drawn by playing a Digimon, with $inTrash to play and declined $autoDeclineOptional",
    async ({ inTrash, autoDeclineOptional, drawn }) => {
      const source = await readCard({
        effectText:
          "[On Play] By playing 1 [Harbor] trait Digimon card from your trash without paying the cost, <Draw 1>.",
      });
      const match = setupCustomScriptMatch({
        autoDeclineOptional,
        cards: { source, harbor, low },
        board: (ids) => ({
          0: {
            hand: [{ card: ids.source, as: "play" }],
            trash: Array<string>(inTrash).fill(ids.harbor),
            deck: [ids.low, ids.low],
          },
          1: {},
        }),
      });
      await match.play("play");
      expect(match.state.players[0]!.battleArea).toHaveLength(1 + drawn);
      expect(match.state.players[0]!.hand).toHaveLength(drawn);
    },
  );

  it.each([true, false])("saves itself by digivolving, with the card in hand %s", async (isInHand) => {
    const source = await readCard({
      effectText:
        "[All Turns] When this Digimon would leave the battle area, by digivolving it into [High Reef] in the hand without paying the cost, it doesn't leave.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, name: "Saved Reef", level: 4, colors: [CardColor.Red] },
        low,
        high: { ...high, evoCosts: [{ level: 4, color: CardColor.Red, memoryCost: 3 }] },
      },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "leaving" }],
          hand: [isInHand ? ids.high : ids.low],
          deck: [ids.low, ids.low],
        },
        1: {},
      }),
    });
    await match.ready();
    await advance(match.engine).verb.deletePermanent([match.perm("leaving").permanentId], "byEffect");
    await match.resolve();
    const { battleArea, trash } = match.state.players[0]!;
    expect(battleArea.map(({ topCard }) => topCard.cardId)).toEqual(isInHand ? [match.cardIds.high] : []);
    expect(trash).toHaveLength(isInHand ? 0 : 1);
  });

  it("goes from the trash under the Digimon that then gets the DP", async () => {
    const source = await readCard({
      effectText:
        "[On Deletion] By placing this Digimon card as the bottom digivolution card of 1 of your Digimon with the [Harbor] trait, that Digimon gets +2000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, low },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "deleted" },
            { card: ids.harbor, as: "host", under: [ids.low] },
            { card: ids.low, as: "other" },
          ],
        },
        1: {},
      }),
    });
    await match.ready();
    await advance(match.engine).verb.deletePermanent([match.perm("deleted").permanentId], "byEffect");
    await match.resolve();
    const host = match.perm("host");
    expect(host.stack.map(({ cardId }) => cardId)).toEqual([match.cardIds.source, match.cardIds.low]);
    expect(host.currentDP).toBe(5000);
    expect(match.state.players[0]!.trash).toHaveLength(0);
  });

  it.each([1, 0])("needs a digivolution card to place all of them: %s", async (stacked) => {
    const source = await readCard({
      effectText:
        "[When Attacking] By placing all digivolution cards from under this Digimon under 1 of your other Digimon, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, low },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "attacker", under: Array<string>(stacked).fill(ids.low) },
            { card: ids.harbor, as: "host" },
          ],
          deck: [ids.low, ids.low],
        },
        1: { security: [ids.low, ids.low] },
      }),
    });
    await attack({ match, attacker: "attacker" });
    expect(match.perm("host").stack).toHaveLength(stacked);
    expect(match.state.players[0]!.hand).toHaveLength(stacked);
  });

  it("returns cards from the Digimon that attacks, not from another one", async () => {
    const source = await readCard({
      effectText:
        "[Your Turn] When any of your Digimon attack, by returning 2 [Low Reef] from that Digimon's digivolution cards to the bottom of the deck, gain 1 memory.",
    });
    const match = setupCustomScriptMatch({
      memory: 0,
      cards: { source, harbor: { ...harbor, dp: 15000 }, low },
      board: (ids) => ({
        0: {
          battleArea: [
            ids.source,
            { card: ids.harbor, as: "idle", under: [ids.low, ids.low] },
            { card: ids.harbor, as: "attacker", under: [ids.low, ids.low] },
          ],
        },
        1: { security: [ids.low, ids.low] },
      }),
    });
    await attack({ match, attacker: "attacker" });
    expect(["idle", "attacker"].map((alias) => match.perm(alias).stack.length)).toEqual([2, 0]);
    expect(match.state.players[0]!.deck).toHaveLength(2);
    expect(match.state.memory).toBe(1);
  });
});

import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, playCost: 3, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const keeper = { name: "Quiet Keeper", kind: CardKind.Tamer, dp: undefined, level: undefined };
const pebble = { name: "Quiet Pebble", level: 3, dp: 3000 };
const boulder = { name: "Loud Boulder", level: 4, dp: 5000 };
const mountain = { name: "Calm Mountain", level: 6, dp: 12000 };

describe("the last removal sentences that no official card scripts this way, in a real match", () => {
  it("repeats the DP loss only for the Tamers that this effect suspended", async () => {
    const source = await readCard(
      "[On Play] Suspend all of your blue Tamers. For each Tamer you suspend this way, activate the following effect:・1 of your opponent's Digimon gets -2000 DP for the turn.",
    );
    const match = setupCustomScriptMatch({
      cards: {
        source,
        mountain,
        blue: { ...keeper, colors: [CardColor.Blue] },
        red: { ...keeper, name: "Red Keeper", colors: [CardColor.Red] },
      },
      board: (ids) => ({
        0: {
          battleArea: [ids.blue, ids.blue, { card: ids.blue, as: "tired", suspended: true }, ids.red],
          hand: [{ card: ids.source, as: "play" }],
        },
        1: { battleArea: [{ card: ids.mountain, as: "rival" }] },
      }),
    });
    await match.play("play");
    expect(match.perm("rival").currentDP).toBe(8000);
  });

  it.each([
    { tamers: 0, left: ["pebble", "boulder", "mountain"] },
    { tamers: 2, left: ["mountain"] },
  ] as const)("deletes the lowest level again for each of $tamers Tamers", async ({ tamers, left }) => {
    const source = await readCard(
      "[On Play] For each Tamer you have in play, delete 1 of your opponent's Digimon with the lowest level.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, keeper, pebble, boulder, mountain },
      board: (ids) => ({
        0: { battleArea: Array<string>(tamers).fill(ids.keeper), hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.pebble, ids.boulder, ids.mountain] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(
      left.map((name) => match.cardIds[name]),
    );
  });

  it.each([
    { missing: false, trash: 0, security: 1 },
    { missing: true, trash: 2, security: 2 },
  ])("pays with three different names or with none, missing one: $missing", async ({ missing, trash, security }) => {
    const source = await readCard(
      "[On Play] By returning 1 [Quiet Pebble], 1 [Loud Boulder], and 1 [Calm Mountain] from your trash to the bottom of your deck in any order, trash the top card of your opponent's security stack.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble, boulder, mountain },
      board: (ids) => ({
        0: {
          hand: [{ card: ids.source, as: "play" }],
          trash: [ids.pebble, ids.boulder, ...(missing ? [] : [ids.mountain])],
        },
        1: { security: [ids.pebble, ids.pebble] },
      }),
    });
    await match.play("play");
    const [own, rival] = match.state.players;
    expect([own!.trash.length, rival!.security.length]).toEqual([trash, security]);
  });

  it.each([
    { tamers: 2, own: 2, rival: 2 },
    { tamers: 0, own: 0, rival: 4 },
  ])("trashes as many security cards as the $tamers Tamer cards it placed", async ({ tamers, own, rival }) => {
    const source = await readCard(
      "[When Digivolving] By placing up to 3 Tamer cards from this Digimon's digivolution cards as your bottom security cards, trash your opponent's top security cards for each card placed by this effect.",
    );
    const carrier = await readCard("[On Play] Activate 1 of your Digimon's [When Digivolving] effects.");
    const match = setupCustomScriptMatch({
      cards: { source, carrier, keeper, pebble },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, under: [ids.pebble, ...Array<string>(tamers).fill(ids.keeper)] }],
          hand: [{ card: ids.carrier, as: "play" }],
        },
        1: { security: Array<string>(4).fill(ids.pebble) },
      }),
    });
    await match.play("play");
    const [player, opponent] = match.state.players;
    expect([player!.security.length, opponent!.security.length]).toEqual([own, rival]);
  });

  it.each([
    { name: "Quiet Pebble", drawn: 1 },
    { name: "Loud Boulder", drawn: 0 },
  ])("activates the effect only of the Digimon it unsuspended: $name", async ({ name, drawn }) => {
    const source = await readCard(
      "[On Play] Unsuspend 1 of your Digimon. Then, if that Digimon is [Quiet Pebble], activate 1 of its [When Digivolving] effects.",
    );
    const carrier = await readCard("[When Digivolving] <Draw 1>.");
    const match = setupCustomScriptMatch({
      cards: { source, carrier: { ...carrier, name, level: 4 }, pebble },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.carrier, as: "tired", suspended: true }],
          hand: [{ card: ids.source, as: "play" }],
          deck: [ids.pebble, ids.pebble],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.perm("tired").isSuspended).toBe(false);
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it.each([
    { security: 3, left: 2 },
    { security: 4, left: 1 },
  ])("compares the level with the larger of both security stacks: $security", async ({ security, left }) => {
    const source = await readCard(
      "[On Play] Place 1 of your opponent's Digimon with as high or lower a level as the number of cards in your or their security stack at the bottom of their security stack.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, boulder, mountain },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], security: [ids.boulder] },
        1: { battleArea: [ids.mountain, ids.boulder], security: Array<string>(security).fill(ids.boulder) },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea).toHaveLength(left);
  });
});

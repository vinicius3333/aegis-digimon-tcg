import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, type Seat } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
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

type Match = ReturnType<typeof setupCustomScriptMatch>;

async function digivolveBase(match: Match): Promise<void> {
  await match.ready();
  const { permanentId } = match.perm("base");
  const { instanceId } = match.inst("evolved");
  expect(match.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId })).toEqual({ ok: true });
  await match.resolve();
}

async function startTurn(match: Match, seat: Seat): Promise<void> {
  await match.ready();
  match.state.turnSeat = seat;
  await advance(match.engine).recompute();
}

const evolvesFromThree = { level: 4, evoCosts: [{ color: CardColor.Red, level: 3, memoryCost: 0 }] };
const harbormon = { name: "Harbormon", types: ["Harbor"], level: 3, dp: 3000, colors: [CardColor.Red] };
const lanternmon = { name: "Lanternmon", types: ["Harbor"], level: 3, dp: 3000, colors: [CardColor.Red] };
const base = { ...harbormon, name: "Base", types: ["Stranger"] };
const stranger = { name: "Stranger", types: ["Stranger"], level: 4, dp: 5000 };

describe("plays of cards that depend on another card, in a real match", () => {
  it.each([
    { evolved: "lanternKing", played: ["harbormon"] },
    { evolved: "harborKing", played: ["lanternmon"] },
    { evolved: "plainKing", played: [] },
  ] as const)("plays $played after a digivolution into $evolved", async ({ evolved, played }) => {
    const source = await readCard({
      effectText:
        "[Your Turn] When any of your Digimon digivolve, you may play 1 [Harbormon] if that Digimon has [Lantern] in its name or 1 [Lanternmon] if it has [Harbor] in its name from your hand or trash without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...stranger, ...source },
        base,
        harbormon,
        lanternmon,
        lanternKing: { ...evolvesFromThree, name: "Lantern King" },
        harborKing: { ...evolvesFromThree, name: "Harbor King" },
        plainKing: { ...evolvesFromThree, name: "Plain King" },
      },
      board: (ids) => ({
        0: {
          battleArea: [ids.source, { card: ids.base, as: "base" }],
          hand: [{ card: ids[evolved], as: "evolved" }, ids.harbormon],
          trash: [ids.lanternmon],
          deck: [ids.source, ids.source],
        },
        1: {},
      }),
    });
    await digivolveBase(match);
    const [, , ...others] = match.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId);
    expect(others).toEqual(played.map((key) => match.cardIds[key]));
  });

  it.each([
    { preferOptionIndex: 0, played: "stranger", trash: 0, stack: 2 },
    { preferOptionIndex: 1, played: "harbormon", trash: 1, stack: 1 },
  ] as const)("plays the $played the player picks", async ({ preferOptionIndex, played, trash, stack }) => {
    const source = await readCard({
      effectText:
        "[When Digivolving] You may play 1 level 4 Digimon card from your trash or 1 [Harbor] trait Digimon card from this Digimon's digivolution cards without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...evolvesFromThree, ...source }, base, harbormon, stranger },
      preferOptionIndex,
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.base, as: "base", under: [ids.harbormon] }],
          hand: [{ card: ids.source, as: "evolved" }],
          trash: [ids.stranger],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await digivolveBase(match);
    const [player] = match.state.players;
    expect(player!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([
      match.cardIds.source,
      match.cardIds[played],
    ]);
    expect(player!.trash).toHaveLength(trash);
    expect(match.perm("base").stack).toHaveLength(stack);
  });

  it("plays one card of each name from under the Digimon", async () => {
    const source = await readCard({
      effectText:
        "[When Digivolving] You may play 1 of each [Harbor] trait card with different names from this Digimon's digivolution cards without paying the costs.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...evolvesFromThree, ...source },
        base,
        harbormon,
        lanternmon,
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.base, as: "base", under: [ids.harbormon, ids.harbormon, ids.lanternmon] },
            { card: ids.base, as: "ally", under: [ids.lanternmon] },
          ],
          hand: [{ card: ids.source, as: "evolved" }],
          deck: [ids.source, ids.source],
        },
        1: {},
      }),
    });
    await digivolveBase(match);
    const [, , ...others] = match.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId);
    expect(others.sort()).toEqual([match.cardIds.harbormon, match.cardIds.lanternmon].sort());
    expect(match.perm("base").stack).toHaveLength(2);
    expect(match.perm("ally").stack).toHaveLength(1);
  });

  it.each([
    { autoDeclineOptional: false, security: 1 },
    { autoDeclineOptional: true, security: 0 },
  ])("moves the attack to the played Digimon, declined $autoDeclineOptional", async (answers) => {
    const { autoDeclineOptional, security } = answers;
    const source = await readCard({
      effectText:
        "[Opponent's Turn] When any of your opponent's Digimon attack, you may play 1 [Harbormon] from this Digimon's digivolution cards without paying the cost. If you played, you may change the attack target to the Digimon played by this effect.",
    });
    const match = setupCustomScriptMatch({
      autoDeclineOptional,
      cards: { source: { ...stranger, ...source }, harbormon, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "source", under: [ids.harbormon] }],
          security: [ids.stranger],
          deck: [ids.stranger, ids.stranger],
        },
        1: { battleArea: [{ card: ids.stranger, as: "attacker" }], deck: [ids.stranger, ids.stranger] },
      }),
    });
    await startTurn(match, 1);
    expect(
      match.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: match.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    const [player] = match.state.players;
    expect(player!.security).toHaveLength(security);
    expect(player!.battleArea).toHaveLength(1);
    expect(player!.trash.some(({ cardId }) => cardId === match.cardIds.harbormon)).toBe(!autoDeclineOptional);
  });
});

describe("changes around a digivolution, in a real match", () => {
  it.each([
    { evolved: "harborKing", dp: 7000 },
    { evolved: "plainKing", dp: 5000 },
  ] as const)("gives $dp DP to the Digimon that digivolves into $evolved", async ({ evolved, dp }) => {
    const source = await readCard({
      effectText:
        "[Your Turn] When one of your Digimon would digivolve into a Digimon with [Harbor] in its name, that Digimon gets +2000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...stranger, ...source },
        base,
        harborKing: { ...evolvesFromThree, dp: 5000, name: "Harbor King" },
        plainKing: { ...evolvesFromThree, dp: 5000, name: "Plain King" },
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.base, as: "base" },
          ],
          hand: [{ card: ids[evolved], as: "evolved" }],
          deck: [ids.source, ids.source],
        },
        1: {},
      }),
    });
    await digivolveBase(match);
    expect(match.perm("base").currentDP).toBe(dp);
    expect(match.perm("source").currentDP).toBe(5000);
  });

  it.each([
    { colors: [CardColor.Red], memory: 2 },
    { colors: [CardColor.Red, CardColor.Blue, CardColor.Green], memory: 4 },
  ])("reduces the cost by the colors of the new card, ending at $memory memory", async ({ colors, memory }) => {
    const source = await readCard({
      effectText:
        "[Your Turn] When this Digimon would digivolve into a card with [Harbor] in its name, reduce the cost by 1 for each of that card's colors.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...base, ...source },
        stranger: { ...stranger, colors: [CardColor.Yellow, CardColor.Purple] },
        harborKing: {
          name: "Harbor King",
          level: 4,
          colors,
          evoCosts: [{ color: CardColor.Red, level: 3, memoryCost: 4 }],
        },
      },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "base" }, ids.stranger],
          hand: [{ card: ids.harborKing, as: "evolved" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.ready();
    match.state.memory = 5;
    await digivolveBase(match);
    expect(match.state.memory).toBe(memory);
  });

  it.each([
    { security: ["harborKing", "stranger"], memory: 5, top: "harborKing" },
    { security: ["stranger", "stranger"], memory: 4, top: "source" },
  ] as const)("ends at $memory memory with $security in security", async ({ security, memory, top }) => {
    const source = await readCard({
      effectText:
        "[On Play] If it's your turn, search your security stack. This Digimon may digivolve into a Digimon card with the [Harbor] trait among them without paying the cost. Then, shuffle your security stack. If this effect digivolved, gain 1 memory.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...base, ...source, playCost: 1 },
        stranger,
        harborKing: { ...evolvesFromThree, name: "Harbor King", types: ["Harbor"] },
      },
      board: (ids) => ({
        0: {
          hand: [{ card: ids.source, as: "play" }],
          security: security.map((key) => ids[key]),
          deck: [ids.stranger, ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.battleArea[0]!.topCard.cardId).toBe(match.cardIds[top]);
    expect(match.state.memory).toBe(memory);
    expect(player!.security).toHaveLength(top === "source" ? 2 : 1);
  });
});

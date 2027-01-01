import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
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

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const harbor = { types: ["Harbor"], level: 3, dp: 3000, colors: [CardColor.Red] };
const stranger = { types: ["Stranger"], level: 4, dp: 5000 };

describe("plays and uses of cards that no official card words the same way, in a real match", () => {
  it("plays no two cards with the same name", async () => {
    const source = await readCard({
      effectText:
        "[On Play] You may play up to 2 level 3 Digimon cards with different names from your trash without paying the costs.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, keeper: { ...harbor, name: "Keeper" } },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], trash: [ids.harbor, ids.harbor, ids.keeper] },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.battleArea.map(({ topCard }) => topCard.cardId).sort()).toEqual(
      [match.cardIds.source, match.cardIds.harbor, match.cardIds.keeper].sort(),
    );
    expect(player!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.harbor]);
  });

  it.each([
    { preferOptionIndex: 0, played: ["harbor", "harbor"] },
    { preferOptionIndex: 1, played: ["giant"] },
  ] as const)(
    "plays $played when the player picks choice $preferOptionIndex",
    async ({ preferOptionIndex, played }) => {
      const source = await readCard({
        effectText:
          "[On Play] You may play 2 level 3 Digimon cards or 1 level 5 Digimon card from your trash without paying the costs.",
      });
      const match = setupCustomScriptMatch({
        cards: { source, harbor, giant: { ...stranger, level: 5 } },
        preferOptionIndex,
        board: (ids) => ({
          0: { hand: [{ card: ids.source, as: "play" }], trash: [ids.harbor, ids.giant, ids.harbor] },
          1: {},
        }),
      });
      await match.play("play");
      const [, ...others] = match.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId);
      expect(others).toEqual(played.map((key) => match.cardIds[key]));
    },
  );

  it.each([
    { autoDeclineOptional: false, drawn: 1 },
    { autoDeclineOptional: true, drawn: 0 },
  ])("draws $drawn for the Option used, declined $autoDeclineOptional", async ({ autoDeclineOptional, drawn }) => {
    const source = await readCard({
      effectText:
        "[On Play] You may use 1 Option card with the [Harbor] trait from your hand without paying the cost. If you used a card with this effect, <Draw 1>.",
    });
    const signal = await readCard({ optionEffectText: "[Main] Gain 1 memory." });
    const match = setupCustomScriptMatch({
      autoDeclineOptional,
      cards: { source, signal: { ...tamer, ...signal, kind: CardKind.Option, types: ["Harbor"] }, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids.signal], deck: [ids.stranger, ids.stranger] },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.deck).toHaveLength(2 - drawn);
    expect(player!.trash).toHaveLength(drawn);
  });

  it.each([
    { ally: "harbor", drawn: 1, memory: 4 },
    { ally: "stranger", drawn: 0, memory: 5 },
  ] as const)("uses its own Option side after deletion beside a $ally: $drawn", async ({ ally, drawn, memory }) => {
    const source = await readCard({
      effectText: "[On Deletion] You may use this card with the use cost reduced by 2.",
      optionEffectText: "[Main] <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, optionName: "Harbor Signal", optionColors: [CardColor.Red], playCost: 3 },
        harbor,
        stranger: { ...stranger, colors: [CardColor.Blue] },
      },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "host" }, ids[ally]], deck: [ids.stranger, ids.stranger] },
        1: {},
      }),
    });
    await match.ready();
    await advance(match.engine).verb.deletePermanent([match.perm("host").permanentId], "byEffect");
    await match.resolve();
    const [player] = match.state.players;
    expect(player!.hand).toHaveLength(drawn);
    expect(player!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.source]);
    expect(match.state.memory).toBe(memory);
  });
});

describe("gates and watchers of played cards, in a real match", () => {
  it.each([
    { field: ["keeper"], drawn: 1, memory: 3 },
    { field: [], drawn: 0, memory: 2 },
  ] as const)("does both steps or none with $field in play", async ({ field, drawn, memory }) => {
    const source = await readCard({
      effectText: "[On Play] If you have a Tamer, by trashing 1 card in your hand, <Draw 1>. Then, gain 1 memory.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, playCost: 3 }, keeper: tamer, stranger },
      board: (ids) => ({
        0: {
          battleArea: field.map((key) => ids[key]),
          hand: [{ card: ids.source, as: "play" }, ids.stranger],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.deck).toHaveLength(2 - drawn);
    expect(player!.trash).toHaveLength(drawn);
    expect(match.state.memory).toBe(memory);
  });

  it.each([
    { colors: [CardColor.Black, CardColor.Yellow], drawn: 1 },
    { colors: [CardColor.Black, CardColor.Yellow, CardColor.Red], drawn: 0 },
    { colors: [CardColor.Black, CardColor.Red], drawn: 0 },
  ])("draws $drawn when a Digimon of the colors $colors is played", async ({ colors, drawn }) => {
    const source = await readCard({
      effectText: "[All Turns] When you play a 2-color black and yellow Digimon, by suspending this Tamer, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, visitor: { ...stranger, colors } },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "watcher" }],
          hand: [{ card: ids.visitor, as: "play" }],
          deck: [ids.visitor],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
    expect(match.perm("watcher").isSuspended).toBe(drawn === 1);
  });

  it.each([
    { played: "harbor", drawn: 1 },
    { played: "stranger", drawn: 0 },
  ] as const)("draws $drawn when a $played is played", async ({ played, drawn }) => {
    const source = await readCard({
      effectText:
        "[Your Turn] When your Digimon are played or digivolve, if any of them have the [Harbor] trait, by suspending this Tamer, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, harbor, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.source], hand: [{ card: ids[played], as: "play" }], deck: [ids.stranger, ids.stranger] },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it("strengthens only the Digimon that received a digivolution card", async () => {
    const source = await readCard({
      effectText:
        "[Your Turn] When effects add digivolution cards under any of your Digimon with the [Harbor] trait, that Digimon gets +1000 DP for the turn.",
    });
    const giver = await readCard({
      effectText: "[On Play] You may place 1 card from your hand under 1 of your [Harbor] trait Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, giver: { ...stranger, ...giver }, harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids.source, { card: ids.harbor, as: "first" }, { card: ids.harbor, as: "second" }],
          hand: [{ card: ids.giver, as: "play" }, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const changes = ["first", "second"].map((alias) => {
      const { currentDP, stack } = match.perm(alias);
      return [currentDP, stack.length];
    });
    expect(changes.sort()).toEqual([
      [3000, 0],
      [4000, 1],
    ]);
  });

  it("leaves play at the end of the turn it was played", async () => {
    const source = await readCard({ effectText: "[On Play] At the end of the turn, delete this Digimon." });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.stranger], hand: [{ card: ids.source, as: "play" }], deck: [ids.stranger] },
        1: { deck: [ids.stranger, ids.stranger], security: [ids.stranger] },
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.battleArea).toHaveLength(2);
    await advance(match.engine).runTurn(0);
    expect(player!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.stranger]);
  });

  it("deletes only a Token", async () => {
    const source = await readCard({ effectText: "[On Play] Delete 1 of your opponent's Tokens." });
    const match = setupCustomScriptMatch({
      cards: {
        source,
        stranger,
        minnow: { name: "Minnow", isToken: true, level: undefined, playCost: undefined, dp: 2000 },
      },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.stranger, ids.minnow] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.stranger]);
  });
});

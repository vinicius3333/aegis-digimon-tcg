import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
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

type Match = ReturnType<typeof setupCustomScriptMatch>;

function getField({ state }: Pick<Match, "state">): string[] {
  return state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId);
}

async function activateMain({ match, alias }: { match: Match; alias: string }): Promise<void> {
  await match.ready();
  const { topCard } = match.perm(alias);
  const [effect] = observe(match.engine).activatableEffects(match.perm(alias));
  expect(
    match.engine.applyIntent(0, {
      type: "activateEffect",
      sourceInstanceId: topCard.instanceId,
      effectKey: effect!.effectKey,
    }),
  ).toEqual({ ok: true });
  await match.resolve();
}

describe("cards played from unusual places, in a real match", () => {
  it("plays only a matching card from the face-down security stack", async () => {
    const source = await readCard({
      effectText:
        "[On Play] You may play 1 [Harbor] trait Digimon card from your security stack without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], security: [ids.stranger, ids.harbor] },
        1: { security: [ids.harbor] },
      }),
    });
    await match.play("play");
    expect(getField(match)).toEqual([match.cardIds.source, match.cardIds.harbor]);
    expect(match.state.players.map(({ security }) => security.map(({ cardId }) => cardId))).toEqual([
      [match.cardIds.stranger],
      [match.cardIds.harbor],
    ]);
  });

  it.each([
    { place: "this Digimon's link cards", played: "own" },
    { place: "1 of your Digimon's digivolution cards", played: "stacked" },
  ] as const)("plays a card from $place", async ({ place, played }) => {
    const source = await readCard({
      effectText: `[Main] [Once Per Turn] You may play 1 [Harbor] trait Digimon card from ${place} without paying the cost.`,
    });
    const match = setupCustomScriptMatch({
      cards: { source, own: harbor, stacked: harbor, other: harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source", linked: [ids.own] },
            { card: ids.stranger, under: [ids.stacked], linked: [ids.other] },
          ],
        },
        1: { battleArea: [{ card: ids.stranger, under: [ids.stacked], linked: [ids.other] }] },
      }),
    });
    await activateMain({ match, alias: "source" });
    expect(getField(match)).toEqual([match.cardIds.source, match.cardIds.stranger, match.cardIds[played]]);
  });

  it.each([
    {
      effectText:
        "[Hand] [Main] If your breeding area is empty, play this card in your breeding area without paying the cost.",
      breeding: true,
      memory: 5,
    },
    {
      effectText: "[Hand] [Main] By suspending 1 of your Tamers, play this card with the play cost reduced by 3.",
      breeding: false,
      memory: 4,
    },
  ])("plays itself from the hand: $effectText", async ({ effectText, breeding, memory }) => {
    const source = await readCard({ effectText });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, playCost: 4 }, keeper: tamer },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.keeper, as: "keeper" }], hand: [{ card: ids.source, as: "source" }] },
        1: {},
      }),
    });
    await match.ready();
    const { instanceId } = match.inst("source");
    const [effect] = JSON.parse(match.inst("source").activatableEffectsJson) as { effectKey: string }[];
    expect(
      match.engine.applyIntent(0, {
        type: "activateEffect",
        sourceInstanceId: instanceId,
        effectKey: effect!.effectKey,
      }),
    ).toEqual({ ok: true });
    await match.resolve();
    const [player] = match.state.players;
    expect(player!.breeding?.topCard.instanceId).toBe(breeding ? instanceId : undefined);
    expect(getField(match)).toEqual([match.cardIds.keeper, ...(breeding ? [] : [match.cardIds.source])]);
    expect(match.perm("keeper").isSuspended).toBe(!breeding);
    expect(match.state.memory).toBe(memory);
  });

  it.each([
    { rule: "This effect can't play cards with the same name as any of your Tamers.", played: "newcomer" },
    { rule: "This effect can't play [New Captain].", played: "captain" },
  ] as const)("plays only what the rider allows: $rule", async ({ rule, played }) => {
    const source = await readCard({
      effectText: `[On Play] You may play 1 Tamer card from your hand without paying the cost. ${rule}`,
    });
    const match = setupCustomScriptMatch({
      cards: {
        source,
        captain: { ...tamer, name: "Old Captain" },
        newcomer: { ...tamer, name: "New Captain" },
      },
      board: (ids) => ({
        0: { battleArea: [ids.captain], hand: [{ card: ids.source, as: "play" }, ids.captain, ids.newcomer] },
        1: {},
      }),
    });
    await match.play("play");
    expect(getField(match)).toEqual([match.cardIds.captain, match.cardIds.source, match.cardIds[played]]);
  });
});

describe("what happens to a card after an effect played it, in a real match", () => {
  it("gives Rush to both Digimon that the effect played", async () => {
    const source = await readCard({
      effectText:
        "[On Play] You may play 2 [Harbor] trait Digimon cards from your trash without paying the cost. Then, all Digimon played by this effect gain <Rush> for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor },
      board: (ids) => ({
        0: {
          battleArea: [ids.harbor],
          hand: [{ card: ids.source, as: "play" }],
          trash: [ids.harbor, ids.harbor],
        },
        1: {},
      }),
    });
    await match.play("play");
    const { battleArea } = match.state.players[0]!;
    expect(battleArea.map((permanent) => observe(match.engine).hasKeyword(permanent, "Rush"))).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });

  it.each([{ tamers: 1 }, { tamers: 0 }])(
    "plays with $tamers Tamer, then deletes it at turn end",
    async ({ tamers }) => {
      const source = await readCard({
        effectText:
          "[On Play] If you have a Tamer, you may play 1 [Harbor] trait Digimon card from your hand without paying the cost. That Digimon gains <Rush> and is deleted at the end of the turn.",
      });
      const match = setupCustomScriptMatch({
        cards: { source, harbor, keeper: tamer, stranger },
        board: (ids) => ({
          0: {
            battleArea: Array<string>(tamers).fill(ids.keeper),
            hand: [{ card: ids.source, as: "play" }, ids.harbor],
            deck: Array<string>(4).fill(ids.stranger),
          },
          1: { deck: Array<string>(4).fill(ids.stranger) },
        }),
      });
      await match.play("play");
      const lasting = [...Array<string>(tamers).fill(match.cardIds.keeper), match.cardIds.source];
      expect(getField(match)).toEqual([...lasting, ...Array<string>(tamers).fill(match.cardIds.harbor)]);
      const played = match.state.players[0]!.battleArea.at(-1)!;
      expect(observe(match.engine).hasKeyword(played, "Rush")).toBe(tamers === 1);
      await advance(match.engine).runTurn(0);
      expect(getField(match)).toEqual(lasting);
      expect(match.state.players[0]!.trash).toHaveLength(tamers);
    },
  );

  it("deletes the played Digimon at the end of the opponent's turn, not before", async () => {
    const source = await readCard({
      effectText:
        "[On Play] You may play 1 [Harbor] trait Digimon card from your hand without paying the cost. At the end of your opponent's turn, delete it.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids.harbor], deck: Array<string>(4).fill(ids.stranger) },
        1: { deck: Array<string>(4).fill(ids.stranger) },
      }),
    });
    await match.play("play");
    await advance(match.engine).runTurn(0);
    expect(getField(match)).toEqual([match.cardIds.source, match.cardIds.harbor]);
    match.state.turnSeat = 1;
    match.state.memory = 3;
    await advance(match.engine).runTurn(1);
    expect(getField(match)).toEqual([match.cardIds.source]);
  });

  it("lets the Digimon that gained the effect play itself again without its [On Play] effects", async () => {
    const [source, gainer] = await Promise.all([
      readCard({
        effectText:
          '[On Play] 1 of your [Harbor] trait Digimon gains "[On Deletion] Play this card without paying its memory cost. Any [On Play] effects on Digimon played with this effect don\'t activate" for the turn.',
      }),
      readCard({ effectText: "[On Play] Draw 1 card." }),
    ]);
    const match = setupCustomScriptMatch({
      cards: { source, gainer: { ...harbor, ...gainer }, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.gainer, as: "gainer" }],
          hand: [{ card: ids.source, as: "play" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const { permanentId } = match.perm("gainer");
    await advance(match.engine).verb.deletePermanent([permanentId], "byEffect");
    await match.resolve();
    const [player] = match.state.players;
    expect(getField(match).sort()).toEqual([match.cardIds.source, match.cardIds.gainer].sort());
    expect(player!.battleArea.some((permanent) => permanent.permanentId === permanentId)).toBe(false);
    expect([player!.trash.length, player!.hand.length]).toEqual([0, 0]);
  });

  it("gives Blocker only to the Digimon that the effect digivolved", async () => {
    const source = await readCard({
      effectText:
        "[On Play] 1 of your [Harbor] trait Digimon may digivolve into a [Fleet] trait Digimon card in the hand without paying the cost. Then, the Digimon this effect digivolved gains <Blocker> until the end of your opponent's turn.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source,
        harbor,
        stranger,
        fleet: { types: ["Fleet"], level: 4, evoCosts: [{ level: 3, color: CardColor.Red, memoryCost: 2 }] },
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.harbor, as: "base" },
            { card: ids.stranger, as: "idle" },
          ],
          hand: [{ card: ids.source, as: "play" }, ids.fleet],
          deck: [ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.perm("base").topCard.cardId).toBe(match.cardIds.fleet);
    expect(
      match.state.players[0]!.battleArea.map((permanent) => observe(match.engine).hasKeyword(permanent, "Blocker")),
    ).toEqual([true, false, false]);
  });
});

describe("joining cards by effects, in a real match", () => {
  it.each([
    { place: "trash", isAllowed: true },
    { place: "hand", isAllowed: true },
    { place: "trash", isAllowed: false },
  ] as const)("DNA digivolves with a card in the $place, allowed $isAllowed", async ({ place, isAllowed }) => {
    const [source, union] = await Promise.all([
      readCard({
        effectText: `[On Play] 1 of your level 4 Digimon and 1 Digimon card in the ${place} may DNA digivolve into a level 5 Digimon card in your hand.`,
      }),
      readCard({ effectText: "[DNA Digivolve] Red Lv.4 + Blue Lv.4: Cost 0" }),
    ]);
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, level: 3 },
        union: { ...union, level: 5 },
        plain: { level: 5 },
        red: { level: 4, colors: [CardColor.Red] },
        added: { level: 4, colors: [isAllowed ? CardColor.Blue : CardColor.Green] },
      },
      board: (ids) => ({
        0: {
          battleArea: [ids.red],
          hand: [{ card: ids.source, as: "play" }, ids.plain, ids.union, ...(place === "hand" ? [ids.added] : [])],
          trash: place === "trash" ? [ids.added] : [],
          deck: [ids.red, ids.red],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(getField(match).sort()).toEqual(
      [match.cardIds.source, isAllowed ? match.cardIds.union : match.cardIds.red].sort(),
    );
    const stacked = [...match.state.players[0]!.battleArea].flatMap(({ stack }) => stack.map(({ cardId }) => cardId));
    expect(stacked.sort()).toEqual(isAllowed ? [match.cardIds.red, match.cardIds.added].sort() : []);
  });

  it("links this Digimon to another Digimon", async () => {
    const source = await readCard({
      effectText: "[Main] You may link this Digimon to 1 of your other Digimon without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, linkDp: 2000, linkRequirementText: "[Link] [Harbor] trait: Cost 1" },
        harbor,
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.harbor, as: "host" },
          ],
        },
        1: { battleArea: [ids.harbor] },
      }),
    });
    await activateMain({ match, alias: "source" });
    expect(getField(match)).toEqual([match.cardIds.harbor]);
    expect(match.perm("host").linked.map(({ cardId }) => cardId)).toEqual([match.cardIds.source]);
    expect(match.perm("host").currentDP).toBe(5000);
    expect(match.state.memory).toBe(5);
  });
});

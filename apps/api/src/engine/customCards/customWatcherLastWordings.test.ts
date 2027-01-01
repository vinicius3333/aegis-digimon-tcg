import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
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

type Match = ReturnType<typeof setupCustomScriptMatch>;

const getField = ({ state }: Match) => state.players[0]!.battleArea.map(({ topCard }) => topCard.instanceId);
const getIds = (cards: Iterable<{ instanceId: string }>) => [...cards].map(({ instanceId }) => instanceId);

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const harbor = { name: "Harbormon", types: ["Harbor"], level: 3, dp: 3000, colors: [CardColor.Red] };
const stranger = { name: "Strangemon", types: ["Stranger"], level: 3, dp: 3000 };
const deletesOwn = (count: number) => ({
  level: 6,
  playCost: 0,
  effects: [
    {
      trigger: "OnPlay",
      actions: [{ kind: "Delete", target: { filter: { controller: "mine", levels: [3] }, count: count || "all" } }],
    },
  ],
});

describe("watchers that no official card words the same way, in a real match", () => {
  it.each([
    { level: 5, drawn: 1 },
    { level: 4, drawn: 0 },
  ])("counts a deleted level $level Digimon as $drawn", async ({ level, drawn }) => {
    const source = await readCard({
      effectText:
        "[On Play] Delete 1 of your opponent's Digimon.\n[Your Turn] When this Digimon deletes an opponent's level 5 or higher Digimon, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, victim: { level } },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], deck: [ids.victim, ids.victim] },
        1: { battleArea: [ids.victim] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea).toHaveLength(0);
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it("adds the card that Digi-Burst trashes to the hand", async () => {
    const source = await readCard({
      inheritedEffectText:
        "[Your Turn] When this card is trashed due to activating this Digimon's <Digi-Burst>, add this card to your hand.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, victim: stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: "BT4-012", as: "host", under: ["BT1-001", { card: ids.source, as: "burst" }] }] },
        1: { battleArea: [ids.victim] },
      }),
    });
    await match.ready();
    activateMain(match, "host");
    await match.resolve();
    expect(getIds(match.state.players[0]!.hand)).toEqual([match.inst("burst").instanceId]);
  });
});

describe("Digimon that would leave the battle area, in a real match", () => {
  it.each([
    { left: "harbor" as const, isSaved: true },
    { left: "stranger" as const, isSaved: false },
  ])("places itself under a $left that would leave: $isSaved", async ({ left, isSaved }) => {
    const guard = await readCard({
      effectText:
        "[All Turns] When another of your Digimon with the [Harbor] trait would leave the battle area, by placing this Digimon as its bottom digivolution card, it doesn't leave.",
    });
    const match = setupCustomScriptMatch({
      cards: { guard: { ...guard, level: 5 }, harbor, stranger, remover: deletesOwn(1) },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.guard, as: "guard" },
            { card: ids[left], as: "leaving", under: [{ card: ids.stranger, as: "under" }] },
          ],
          hand: [{ card: ids.remover, as: "play" }],
        },
        1: {},
      }),
    });
    const [guardId, leavingId] = [match.inst("guard").instanceId, match.inst("leaving").instanceId];
    await match.play("play");
    const [player] = match.state.players;
    const field = [...player!.battleArea].map(({ topCard, stack }) => [topCard.instanceId, ...getIds(stack)]);
    expect(field).toContainEqual(isSaved ? [leavingId, guardId, match.inst("under").instanceId] : [guardId]);
    expect(field.flat().includes(leavingId)).toBe(isSaved);
  });

  it.each([
    { saved: "they don't leave", leaving: 2 },
    { saved: "it doesn't leave", leaving: 1 },
  ])("moves itself out of the breeding area so that $leaving stay: $saved", async ({ saved, leaving }) => {
    const guard = await readCard({
      effectText: `[Breeding] [All Turns] When any of your Digimon with [Harbor] in their names would leave the battle area, by moving this Digimon to the battle area, ${saved}.`,
    });
    const match = setupCustomScriptMatch({
      cards: { guard: { ...guard, level: 5 }, harbor, remover: deletesOwn(0) },
      board: (ids) => ({
        0: {
          breeding: { card: ids.guard, as: "guard" },
          battleArea: Array<string>(leaving).fill(ids.harbor),
          hand: [{ card: ids.remover, as: "play" }],
        },
        1: {},
      }),
    });
    const guardId = match.inst("guard").instanceId;
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.breeding?.topCard).toBeUndefined();
    expect(getField(match)).toContain(guardId);
    expect(player!.battleArea.filter(({ topCard }) => topCard.cardId === match.cardIds.harbor)).toHaveLength(leaving);
  });

  it("returns one digivolution card to the hand and places one face down in security", async () => {
    const source = await readCard({
      effectText:
        "[All Turns] When this Digimon would leave the battle area, from this Digimon's digivolution cards, return 1 Digimon card to the hand and place 1 [Harbor Charm] on top of your security stack.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, level: 3 },
        stranger,
        charm: { ...tamer, name: "Harbor Charm" },
        remover: deletesOwn(1),
      },
      board: (ids) => ({
        0: {
          battleArea: [
            {
              card: ids.source,
              as: "leaving",
              under: [
                { card: ids.charm, as: "charm" },
                { card: ids.stranger, as: "returned" },
              ],
            },
          ],
          hand: [{ card: ids.remover, as: "play" }],
          security: [ids.stranger],
        },
        1: {},
      }),
    });
    const [charmId, returnedId] = [match.inst("charm").instanceId, match.inst("returned").instanceId];
    await match.play("play");
    const [player] = match.state.players;
    expect(getIds(player!.hand)).toEqual([returnedId]);
    expect(player!.security).toHaveLength(2);
    expect(player!.security[0]).toMatchObject({ instanceId: charmId, faceUp: false });
  });

  it("goes under a card that it plays from the trash only", async () => {
    const source = await readCard({
      effectText:
        "[All Turns] When this Digimon would leave the battle area, by playing 1 Digimon card with the [Harbor] trait from your trash, place this Digimon as that Digimon's bottom digivolution card.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, level: 3 }, harbor: { ...harbor, level: 4 }, stranger, remover: deletesOwn(1) },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "leaving", under: [{ card: ids.harbor, as: "under" }] }],
          trash: [ids.stranger, { card: ids.harbor, as: "played" }],
          hand: [{ card: ids.remover, as: "play" }],
        },
        1: {},
      }),
    });
    const [leavingId, playedId] = [match.inst("leaving").instanceId, match.inst("played").instanceId];
    await match.play("play");
    const host = match.state.players[0]!.battleArea.find(({ topCard }) => topCard.instanceId === playedId);
    expect(getIds(host?.stack ?? [])).toContain(leavingId);
    expect(getField(match)).not.toContain(leavingId);
  });
});

describe("digivolution costs that a watcher lowers, in a real match", () => {
  it.each([
    { name: "Harbormon", isReduced: true },
    { name: "Strangemon", isReduced: false },
  ])("lowers the cost of $name in the main phase: $isReduced", async ({ name, isReduced }) => {
    const source = await readCard({
      effectText:
        "[Main] When one of your Digimon would digivolve into a Digimon card with [Harbor] in its name, by suspending this Tamer, reduce the digivolution cost by 1.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, ...tamer },
        harbor,
        evolved: { name, level: 4, evoCosts: [{ color: CardColor.Red, level: 3, memoryCost: 3 }] },
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.harbor, as: "base" },
          ],
          hand: [{ card: ids.evolved, as: "evolved" }],
        },
        1: {},
      }),
    });
    await digivolve({ match, base: "base", evolved: "evolved" });
    expect(match.state.memory).toBe(isReduced ? 3 : 2);
    expect(match.perm("source").isSuspended).toBe(isReduced);
  });

  it.each([
    { base: "source", reduction: 1 },
    { base: "other", reduction: 0 },
  ])("takes $reduction off when the $base Tamer digivolves", async ({ base, reduction }) => {
    const source = await readCard({
      effectText: "[Your Turn] When this Tamer digivolves into a green Digimon, reduce the digivolution cost by 1.",
    });
    const green = { ...tamer, colors: [CardColor.Green] };
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, ...green }, other: green },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.other, as: "other" },
          ],
          hand: [{ card: "BT7-046", as: "evolved" }],
          deck: [ids.other],
        },
        1: {},
      }),
    });
    await match.ready();
    const before = match.state.memory;
    await digivolve({ match, base, evolved: "evolved" });
    expect(before - match.state.memory).toBe(2 - reduction);
  });
});

describe("lasting and repeated effects that no official card words the same way, in a real match", () => {
  it.each([
    { where: "an empty breeding area", breeding: false },
    { where: "a Digimon in the breeding area", breeding: true },
  ])("hatches or moves with $where", async ({ breeding }) => {
    const source = await readCard({
      effectText:
        "[Main] You may suspend this Tamer to hatch 1 Digi-Egg card to an empty space in your breeding area, or move 1 level 3 or higher Digimon from your breeding area to your battle area.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, ...tamer }, harbor },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "source" }],
          eggDeck: [{ card: "BT1-001", as: "egg" }],
          ...(breeding && { breeding: { card: ids.harbor, as: "grown" } }),
        },
        1: {},
      }),
    });
    await match.ready();
    activateMain(match, "source");
    await match.resolve();
    const [player] = match.state.players;
    expect(match.perm("source").isSuspended).toBe(true);
    expect(player!.breeding?.topCard?.instanceId).toBe(breeding ? undefined : match.inst("egg").instanceId);
    expect(player!.battleArea).toHaveLength(breeding ? 2 : 1);
  });

  it("deletes the Digimon that attacked at the end of that attack", async () => {
    const source = await readCard({
      effectText:
        "[On Play] 1 of your Digimon with [Harbor] in its name may gain <Rush> for the turn and attack. At the end of that attack, delete it.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.harbor, as: "runner", enteredThisTurn: true }],
          hand: [{ card: ids.source, as: "play" }],
        },
        1: { security: ["BT1-085", ids.stranger] },
      }),
    });
    const playedId = match.inst("play").instanceId;
    await match.play("play");
    expect(match.state.players[1]!.security).toHaveLength(1);
    expect(getField(match)).toEqual([playedId]);
  });

  it("keeps every Digimon suspended that the counted effect suspended", async () => {
    const source = await readCard({
      effectText:
        "[On Play] For each of your Tamers, suspend 1 of your opponent's Digimon. They don't unsuspend during your opponent's next unsuspend phase.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.keeper, ids.keeper], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.stranger, ids.stranger, ids.stranger] },
      }),
    });
    await match.play("play");
    const field = [...match.state.players[1]!.battleArea];
    const held = field.filter((permanent) =>
      observe(match.engine).isRestricted(permanent, "unsuspendDuringOwnUnsuspendPhase"),
    );
    expect(field.filter(({ isSuspended }) => isSuspended)).toEqual(held);
    expect(held).toHaveLength(2);
  });

  it("repeats both DP changes for each Digimon the opponent had", async () => {
    const source = await readCard({
      effectText:
        "[On Play] For each of your opponent's Digimon, activate the effect below:\n・1 of your Digimon gets +3000 DP for the turn and 1 of their Digimon gets -2000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 1000 }, victim: { ...stranger, dp: 9000 } },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.victim, ids.victim] },
      }),
    });
    await match.play("play");
    expect(match.perm("play").currentDP).toBe(7000);
    const left = [...match.state.players[1]!.battleArea].map(({ currentDP }) => currentDP);
    expect(left.reduce((total, dp) => total + dp, 0)).toBe(18_000 - 4000);
  });
});

type DigivolveParams = { match: Match; base: string; evolved: string };

async function digivolve({ match, base, evolved }: DigivolveParams): Promise<void> {
  await match.ready();
  const permanentId = match.perm(base).permanentId;
  const { instanceId } = match.inst(evolved);
  expect(match.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId })).toEqual({ ok: true });
  await match.resolve();
}

function activateMain(match: Match, alias: string): void {
  const permanent = match.perm(alias);
  const [effect] = JSON.parse(permanent.activatableEffectsJson || "[]") as { effectKey: string }[];
  expect(
    match.engine.applyIntent(0, {
      type: "activateEffect",
      sourceInstanceId: permanent.topCard.instanceId,
      effectKey: effect?.effectKey ?? "",
    }),
  ).toEqual({ ok: true });
}
